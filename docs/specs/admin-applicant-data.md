# Spec: Adminin gördüğü başvuran/üye verisi (KVKK)

> Hedef: Admin, etkinlik kayıtlılarını ve ilan başvurularını yönetirken üyelerin profil verisini **gerekli ölçüde** görebilsin; saklama ve audit kuralları belirgin olsun.

## 1. Hangi alanlar nerede görünür?

| Alan                                           | `Profile.*Visibility` | Üye dizini (üye gözü)                                                                                                          | Admin: kayıtlı/başvuran listesi                                                                                                                                                                                                                   |
| ---------------------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `firstName`, `lastName`                        | her zaman             | Görünür                                                                                                                        | Görünür                                                                                                                                                                                                                                           |
| `email`                                        | `emailVisibility`     | **Asla raw** ([`directory.service.ts`](../../apps/api/src/modules/directory/directory.service.ts) `serialize()` `email: null`) | **Görünür** (admin görevi gerekli — bildirim ve iletişim için)                                                                                                                                                                                    |
| `phone`                                        | `phoneVisibility`     | `ALL`/`CONNECTIONS` kuralına göre                                                                                              | **Bypass yok**: kullanıcı `HIDDEN` seçtiyse admin de görmez; UI "Üye paylaşmadı" notu gösterir. **İstisna**: kullanıcı başvuru/kayıt sırasında "iletişim için telefonumu paylaşmayı kabul ediyorum" onay kutusunu işaretlerse snapshot'a yazılır. |
| `program`, `graduationYear`, `fieldOfStudy`    | yok                   | Görünür                                                                                                                        | Görünür                                                                                                                                                                                                                                           |
| `city`, `country`                              | yok                   | Görünür                                                                                                                        | Görünür                                                                                                                                                                                                                                           |
| `bio`, `linkedinUrl`, `websiteUrl`, `photoUrl` | yok                   | Görünür                                                                                                                        | Görünür                                                                                                                                                                                                                                           |
| `twoFactorSecret`, OAuth `googleId/linkedinId` | sistem                | yok                                                                                                                            | yok                                                                                                                                                                                                                                               |

> Mevcut [`directory.service.ts`](../../apps/api/src/modules/directory/directory.service.ts) `serialize()` davranışı: `email` her zaman `null`, `ctx.admin === true` iken telefon `phoneVisibility` bypass'lı. **Bu spec telefon kuralını sıkılaştırıyor**: admin UI'sı yine telefonu görür ama yalnız üye `phoneVisibility !== 'HIDDEN'` veya başvuru anında telefon iletişim onayı verdiyse. Aksi halde admin görüntüsünde "—" döner.

## 2. KVKK / aydınlatma

### 2.1 Sign-up

`apps/web/src/app/[locale]/auth/sign-up/page.tsx` formuna iki onay eklenir:

- "Topluluk üyelik politikasını ve gizlilik metnini okudum, kabul ediyorum." (zorunlu — mevcut `acceptTerms`)
- (Opsiyonel) "İletişim için telefonumun topluluk yöneticisine gösterilmesine izin veriyorum." → `Profile.phoneVisibility = ALL` veya yeni `Profile.phoneShareWithAdmins = true` alanı (basitlik için **mevcut `phoneVisibility`**'i kullanırız, "ALL"/"CONNECTIONS" UI seçimi profil sayfasında zaten var).

### 2.2 Etkinliğe RSVP / başvuru anı

Modal'da aydınlatma metni:

> Topluluk yöneticisi bu etkinliğe/ilana kaydolan üyelerin ad, e-posta, program, sınıf yılı bilgisini görür. Telefonunuz yalnız "tüm üyelere açık" olarak işaretlediyseniz görünür.

Onaylanmadan başvuru/kayıt gönderilmez (bir checkbox: `acknowledgedDataNotice: true`).

## 3. Snapshot kuralı (yalnız `OpportunityApplication`)

`OpportunityApplication.snapshot` JSON'unda aşağıdakiler **başvuru anında** kopyalanır:

```ts
{
  fullName, email,
  phone: phoneVisibility !== 'HIDDEN' ? Profile.phone : null,
  program, graduationYear, fieldOfStudy, city, country,
  linkedinUrl, websiteUrl, bio, photoUrl
}
```

Snapshot, sonradan profilde değişiklik olsa da admin için sabit kalır (denklik amacıyla).

> `EventRegistration` snapshot tutmaz — etkinlikte adminin gerçek-zamanlı profile bakması yeterli (yer/yaka kartı için CSV alır).

## 4. Saklama ve silme

| Olay                                                           | Süre     | Davranış                                                                                                                                                                |
| -------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Etkinlik bittikten **6 ay** sonra                              | otomatik | `EventRegistration` satırları yıllık raporu güçlendirmek için tutulur; ama notlar (`notes`) anonimleştirilir (boşaltılır).                                              |
| İlan başvurusu `REJECTED`/`WITHDRAWN` durumunda **3 ay** sonra | otomatik | `coverLetter`, `cvUrl` boşaltılır; `snapshot` `null`'lara indirilir; `status` korunur.                                                                                  |
| Kullanıcı hesabını siler                                       | anında   | `User.deletedAt` ile soft-delete (mevcut). `OpportunityApplication` Cascade ile silinir. **Snapshot içinde isim/e-posta varsa yine silinir** (Cascade modelde tanımlı). |

Otomatik temizlik: cron / işçi (Bull / arka plan) yerine ilk sürümde **el ile** SQL veya admin endpoint ile çalıştırılır (ileride `apps/api/src/modules/admin/cleanup.ts` cron'u eklenir). MVP'de doküman + manuel.

## 5. Audit

`AuditLog` (mevcut) zorunlu kayıt eylemleri:

| Eylem                            | `action`                     | `entity`                  | Notlar                    |
| -------------------------------- | ---------------------------- | ------------------------- | ------------------------- |
| Etkinlik kayıt listesini görme   | `EVENT_REGISTRATIONS_VIEW`   | `event`                   | meta: `count`             |
| Etkinlik kayıt CSV               | `EVENT_REGISTRATIONS_EXPORT` | `event`                   |                           |
| İlan başvuruları listesini görme | `OPP_APP_VIEW_LIST`          | `opportunity`             |                           |
| Başvuru durumu değiştirme        | `OPP_APP_STATUS_UPDATE`      | `opportunity_application` | meta: `previous`, `next`  |
| İlan başvurusu CSV               | `OPP_APP_EXPORT`             | `opportunity`             |                           |
| Üye CSV                          | `MEMBERS_EXPORT`             | `users`                   | (mevcut export'a eklenir) |

## 6. UI/UX kuralları

- Admin tablolarında telefon görünmüyorsa "—" yerine grafik bir "kilit" ikonu + tooltip ("Üye paylaşmadı") gösterilir.
- E-posta her zaman görünür ama tıklanabilir mailto link'i değil — admin manuel kopyalar (yanlışlıkla otomatik hareket önleme).
- CSV'lerde "PHONE" kolonu boş olabilir; başlığı "Telefon (paylaşılmışsa)" olarak işaretlenir.

## 7. Test

- Unit: snapshot oluşturucu fonksiyonu için, `phoneVisibility = HIDDEN` durumda `phone` `null` döndüğünü doğrula.
- E2e: KVKK onay kutusu işaretlenmeden başvuru → 400.
- E2e: admin etkinlik kayıt listesinde `phoneVisibility = HIDDEN` üyenin telefonu boş.
- Audit: `OPP_APP_STATUS_UPDATE` log satırında `meta.previous` ve `meta.next` mevcut.

## 8. Çıktıya yansıyan kararlar

- **Yeni Prisma alanı yok** (mevcut `phoneVisibility` yeterli).
- **Yeni Zod alanı**: başvuru/RSVP modallarında `acknowledgedDataNotice: z.literal(true)` (yalnız client-side kontrol; backend'de body'de zorunlu, audit log'a yazılır).
- **i18n**: `data.notice.event`, `data.notice.opportunity`, `data.notice.phoneOptional` anahtarları (`packages/i18n/src/{tr,en,fr}.json`).
