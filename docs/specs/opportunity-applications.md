# Spec: İlan başvuru (Opportunity application) akışı

> Hedef: Bir kullanıcının topluluk panosundaki bir **fırsat / iş ilanına** **platform üzerinden başvurabilmesi** ve admin'in bu başvuruları **takip edip durum atayabilmesi**.

## 1. Mevcut durum

- [`Opportunity`](../../apps/api/prisma/schema.prisma) sadece pano: `applyUrl` veya `contactEmail` ile başvuru **dış mecrada** yapılır.
- Platform üzerinde "başvurdum / başvurum durumu" verisi yok.

## 2. Yeni model: `OpportunityApplication`

Prisma:

```prisma
enum OpportunityApplicationStatus {
  NEW
  REVIEWED
  ACCEPTED
  REJECTED
  WITHDRAWN
}

model OpportunityApplication {
  id            String                       @id @default(uuid()) @db.Uuid
  opportunityId String                       @db.Uuid
  opportunity   Opportunity                  @relation(fields: [opportunityId], references: [id], onDelete: Cascade)
  userId        String                       @db.Uuid
  user          User                         @relation(fields: [userId], references: [id], onDelete: Cascade)
  status        OpportunityApplicationStatus @default(NEW)
  coverLetter   String?                      @db.VarChar(4000)
  cvUrl         String?
  /// Snapshot of relevant profile fields at time of apply, so admin always sees the data the user submitted with.
  snapshot      Json
  reviewedById  String?                      @db.Uuid
  reviewedAt    DateTime?
  adminNote     String?                      @db.VarChar(2000)

  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  @@unique([opportunityId, userId])
  @@index([opportunityId, status])
  @@index([userId])
  @@map("opportunity_applications")
}
```

`Opportunity` modeline:

```prisma
applications OpportunityApplication[]
```

`User` modeline:

```prisma
opportunityApplications  OpportunityApplication[]
```

`snapshot` JSON şeması:

```ts
{
  fullName: string;
  email: string;
  phone?: string | null;
  program?: 'TWO_IE' | 'EIER_ESTHER' | null;
  graduationYear?: number | null;
  fieldOfStudy?: string | null;
  city?: string | null;
  country?: string | null;
  linkedinUrl?: string | null;
  bio?: string | null;
  photoUrl?: string | null;
}
```

## 3. Yetki ve akış

| Aksiyon                       | Endpoint                                                           | Rol/durum                                                                |
| ----------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| Başvur                        | `POST /opportunities/:id/apply`                                    | ACTIVE üye, kendisi yazar değil, ilan arşivlenmemiş, `expiresAt` geçmedi |
| Kendi başvurularımı listele   | `GET /opportunities/applications/me`                               | ACTIVE üye                                                               |
| Geri çek                      | `DELETE /opportunities/applications/:applicationId`                | Sadece sahibi (status → `WITHDRAWN`)                                     |
| Admin: ilan başvurularını gör | `GET /admin/opportunities/:id/applications`                        | ADMIN                                                                    |
| Admin: durum güncelle         | `PATCH /admin/opportunity-applications/:id`                        | ADMIN                                                                    |
| Admin: CSV                    | `GET /admin/export/opportunity-applications.csv?opportunityId=...` | ADMIN                                                                    |

### `POST /opportunities/:id/apply`

Body (Zod):

```ts
export const ApplyOpportunityDtoSchema = z.object({
  coverLetter: z.string().max(4000).optional(),
  cvUrl: z.string().url().optional(),
});
```

Davranış:

1. İlan bulunup arşivli/expired değilse devam et.
2. Aynı `(opportunityId, userId)` zaten varsa `409 ALREADY_APPLIED`.
3. Profil snapshot'ı `Profile` + `User` üzerinden kopyalanır (`phone` her zaman dahil; admin görüntülerken policy uygular).
4. `OpportunityApplication.status = NEW`.
5. **Admin'lere bildirim**: in-app + e-posta (en yakın aktif `ADMIN` kullanıcılarına; mevcut `MailService` + `NotificationsService`).
6. Yanıt: yeni başvurunun özet objesi.

### `GET /admin/opportunities/:id/applications`

Yanıt:

```json
{
  "opportunity": { "id": "...", "title": "...", "company": "...", "type": "INTERNSHIP" },
  "items": [
    {
      "id": "...",
      "status": "NEW",
      "createdAt": "...",
      "coverLetter": "...",
      "cvUrl": "...",
      "user": { "id": "...", "fullName": "...", "email": "...", "photoUrl": "..." },
      "snapshot": { "phone": "...", "program": "...", "graduationYear": 2027 }
    }
  ],
  "total": 12
}
```

### `PATCH /admin/opportunity-applications/:id`

Body:

```ts
export const UpdateOpportunityApplicationDtoSchema = z.object({
  status: z.enum(['NEW', 'REVIEWED', 'ACCEPTED', 'REJECTED']),
  adminNote: z.string().max(2000).optional(),
});
```

Davranış:

- `reviewedById = adminId`, `reviewedAt = now()`.
- Statü değiştiğinde kullanıcıya bildirim ve e-posta (basit metin: "Başvurunuzun durumu güncellendi: ACCEPTED").
- `WITHDRAWN`'a admin geçemez (yalnız kullanıcı).

## 4. Geriye uyumluluk

`Opportunity.applyUrl` doluysa: ilan UI'da "External" rozetiyle gösterilir, **platform içi başvuru butonu yine açıktır** (admin platform üzerinden takip etmek isterse). UI'da "Bu ilana doğrudan şirket sitesinden de başvurabilirsiniz" notu görünür.

`contactEmail` korunur, başvuru sonrası kullanıcıya e-postada yer alır.

## 5. Bildirim metinleri

- Kullanıcıya başvuru alındı:
  - subject: `Başvurunuz alındı – {title}`
  - body: kısa metin + ilan linki.
- Adminlere yeni başvuru:
  - subject: `Yeni başvuru – {title}`
  - body: aday adı + admin linki (`/admin/opportunities/:id/applications`).
- Statü güncelleme: aynı şablon üç dilde (TR/EN/FR) — i18n key'leri `opportunityApplication.*`.

## 6. UI

### Üye tarafı

`apps/web/src/app/[locale]/(member)/opportunities/[id]/page.tsx`:

- Sayfada **"Başvur"** butonu görünür şartlar:
  - Kullanıcı `ACTIVE` ve ilanın yazarı değilse.
  - Henüz başvurmamışsa.
  - `expiresAt` geçmediyse, `isArchived: false`.
- Modal: kapak yazısı (textarea, opsiyonel) + "CV bağlantısı" alanı (URL, opsiyonel; ileride `POST /me/cv` ile genişletilebilir).
- "Başvurularım" listesi: `apps/web/src/app/[locale]/(member)/opportunities/applications/page.tsx`.

### Admin tarafı

`apps/web/src/app/[locale]/(member)/admin/opportunities/[id]/applications/page.tsx`:

- Tablo: aday foto + ad, başvuru tarihi, statü dropdown (NEW/REVIEWED/ACCEPTED/REJECTED), admin notu.
- "CSV indir" butonu.
- Adaya tıklanırsa `Drawer` açar: snapshot + cover letter + CV linki + üye profil linki (`/directory/[id]` veya `/admin/users/[id]`).

## 7. KVKK ve veri politikası

Detay: [`admin-applicant-data.md`](admin-applicant-data.md).

- Snapshot kullanıcının başvuru anındaki rızasıyla saklanır; **profil sonradan güncellense de admin başvurudaki anlık veriyi görür**.
- Kullanıcı hesabını silerse `OpportunityApplication.user` `onDelete: Cascade` ile silinir; admin tarafında "kullanıcı kaldı" demesi için snapshot içinde `fullName`, `email` zaten saklanır (admin geçmiş kayıtlara bakabilir; KVKK ile uyumlu olarak silme isteği gelirse [`User.deletedAt` soft-delete](../../apps/api/prisma/schema.prisma) yerine **hard delete** isteniyorsa Cascade çalışır — bu davranış audit'te işaretlenir).

## 8. Audit

- `OPP_APP_CREATE` (kullanıcı tarafı; not: actor = kullanıcı kendisi, sensitive değil — yine de log için).
- `OPP_APP_VIEW_LIST` (admin liste açtığında, sadece bir kez per session yeterli — implementation detayı, MVP'de her açılışta logla).
- `OPP_APP_STATUS_UPDATE` (ADMIN durum değişikliği) — meta: `previous`, `next`, `applicationId`.
- `OPP_APP_EXPORT` (CSV).

## 9. Test

- API e2e: aynı ilana iki kere başvurma → 409, başvurmadan sonra durum güncellemesinin notification yaratması.
- Web e2e: üye `/opportunities/[id]` → Başvur → modal → submit → "Başvurularım" listesinde NEW görünür.
- Admin e2e: `/admin/opportunities/[id]/applications` → statü değiştir → kullanıcıda bildirim.
