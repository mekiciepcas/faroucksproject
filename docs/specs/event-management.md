# Spec: Etkinlik (Event) yönetimi

> Hedef: Tek-kurulum bir üniversite öğrenci topluluğu için **admin merkezli etkinlik yönetimi** ve **kayıtlı kullanıcıların admin tarafından görülebilmesi**.

## 1. Kapsam

- Admin etkinlik **oluşturur, günceller, iptal eder**.
- Üye etkinliğe **RSVP** yapar, iptal eder, takvim (`.ics`) indirir.
- Admin bir etkinliğin **kayıtlı (registrant) listesini** görür ve CSV olarak indirir.
- Mevcut **post-event** akışı (özet + fotoğraflar) korunur.

Multi-tenant değil: tek topluluk, tek admin grubu.

## 2. Roller ve yetki

| İşlem                                                   | Mevcut                                                                                                           | Hedef                                                                                                                       |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `POST /events`                                          | `VERIFIED` veya `ADMIN` ([`events.service.ts`](../../apps/api/src/modules/events/events.service.ts), `create()`) | Aynı (öğrenci topluluğunda admin = etkinlik komitesi; VERIFIED kalsın ki ileride etkinlik sorumlularına yetki verilebilsin) |
| `PATCH /events/:id`                                     | **Yok**                                                                                                          | **ADMIN** + etkinlik organizatörü (`organizerId === user.id`)                                                               |
| `DELETE /events/:id`                                    | Yok                                                                                                              | **ADMIN** (yumuşak iptal: `cancelledAt`)                                                                                    |
| `POST /events/:id/register`                             | ACTIVE üye                                                                                                       | Aynı                                                                                                                        |
| `DELETE /events/:id/register`                           | ACTIVE üye                                                                                                       | Aynı                                                                                                                        |
| `GET /admin/events/:id/registrations`                   | **Yok**                                                                                                          | **ADMIN**                                                                                                                   |
| `GET /admin/export/event-registrations.csv?eventId=...` | **Yok**                                                                                                          | **ADMIN**                                                                                                                   |
| `PATCH /admin/events/:id/post-event`                    | ADMIN ([`admin.controller.ts`](../../apps/api/src/modules/admin/admin.controller.ts))                            | Korunur                                                                                                                     |

## 3. Lifecycle

```
draft (opsiyonel) → published → in_progress → completed → archived
                              ↘ cancelled (cancelledAt set)
```

Veri modeli sadeleştirme:

- `Event` üzerinde mevcut alanlar yeterli.
- Yeni opsiyonel alan: `cancelledAt: DateTime?` (iptal edilen etkinliği listede "İPTAL" rozetiyle göstermek için).
- `draft` durumu için ayrı kolon **gerekmiyor**: `publishedAt` `Event.createdAt`'ten ayrı tutulmuyor; ileride istenirse eklenir.

## 4. RSVP politikası

- Kapasite (`Event.capacity`) doluysa `EVENT_FULL` (mevcut davranış korunur).
- Etkinlik başladıktan sonra RSVP kabul edilmez (`EVENT_PAST`).
- İptal: `endsAt`'ten önce her zaman mümkün.
- Kayıt durumu: `REGISTERED` / `CANCELLED` / `ATTENDED` (mevcut `RegistrationStatus`).
- Aynı kullanıcı için tek kayıt (`@@unique([eventId, userId])` mevcut).
- Bu spec **waitlist eklemiyor**: kapasite aşıldığında kullanıcıya açık mesaj döner. (İleride genişletmeye açık.)

## 5. Admin görünümü

### `GET /admin/events/:id/registrations`

Yanıt:

```json
{
  "event": { "id": "...", "title": "...", "startsAt": "...", "capacity": 100 },
  "registrations": [
    {
      "id": "...",
      "userId": "...",
      "status": "REGISTERED",
      "createdAt": "...",
      "user": {
        "id": "...",
        "fullName": "Ada Lovelace",
        "email": "ada@example.com",
        "photoUrl": "...",
        "program": "2iE",
        "graduationYear": 2027,
        "phone": "+90...",
        "phoneVisibility": "HIDDEN"
      }
    }
  ],
  "total": 42
}
```

Kurallar:

- Sadece `Roles('ADMIN')` ([`roles.guard.ts`](../../apps/api/src/common/guards/roles.guard.ts)).
- Telefonu döndürürken `phoneVisibility` admin için bypass edilir (`directory.service.ts` desenine paralel), fakat kullanıcı `HIDDEN` seçmişse UI tarafında "Üye paylaşmadı" notu gösterilir.
- E-posta her durumda gösterilir (admin görevi için gerekli; KVKK uyarısı [`admin-applicant-data.md`](admin-applicant-data.md)).

### `GET /admin/export/event-registrations.csv?eventId=:id`

Sütunlar: `eventId, eventTitle, registrationId, registrationStatus, registeredAt, userId, fullName, email, phone, program, graduationYear, country`.

`?eventId` verilmezse tüm etkinliklerin tüm kayıtlarını döndürür (yöneticinin yıllık raporu).

## 6. Post-event akışı (korunur)

[`AdminController.updateEventPostEvent`](../../apps/api/src/modules/admin/admin.controller.ts) endpoint'i değişmez. Web'de **etkinlik detayı admin sayfası** (`/admin/events/[id]`):

- Üst kısım: temel bilgiler + kayıtlı sayısı + "CSV indir" butonu.
- Alt kısım: post-event özeti ve fotoğraf URL'leri (mevcut).

## 7. Web sayfaları

- `apps/web/src/app/[locale]/(member)/admin/events/[id]/registrations/page.tsx` — kayıt listesi (yeni).
- `apps/web/src/app/[locale]/(member)/admin/events/page.tsx` — admin etkinlik listesi (mevcut admin shell altına eklenir; ileride bir tekrar dolduracak).
- Üye tarafı `events/[id]` sayfası değişmez.

## 8. Test ve doğrulama

- API e2e (`apps/api/test/`): admin olmayanın `403`, admin'in 200 döndürmesi.
- CSV testi: en az 1 kayıtlı kullanıcı için doğru kolonların döndüğü.
- Web Playwright (`apps/web/e2e`): admin oturumuyla `/admin/events/[id]/registrations` sayfasının açılması.

## 9. Çıktı şeması (Zod)

`packages/types/src/event.ts` üzerine eklenecek:

```ts
export const UpdateEventDtoSchema = CreateEventDtoSchema.partial();
export const AdminEventRegistrationsQuerySchema = z.object({
  eventId: z.string().uuid().optional(),
});
```

`EventType` enum'undaki `AG`, `GALA` alumni-merkezli; bu spec değiştirmiyor — i18n'de `etiket` olarak topluluk-uyumlu metinlere haritalanır ([`impl-i18n-signup`](../../faroucksproject/docs/specs/admin-applicant-data.md)).

## 10. Audit

Admin işlemleri `AuditLog`'a yazılır:

- `EVENT_CREATE`, `EVENT_UPDATE`, `EVENT_CANCEL`
- `EVENT_REGISTRATIONS_VIEW` (her listeleme)
- `EVENT_REGISTRATIONS_EXPORT` (CSV indirme)

`actorId`, `entity = 'event'`, `entityId = eventId`, `meta` opsiyonel.
