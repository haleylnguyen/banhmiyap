# Đưa Bánh Mì Yap lên mạng — hướng dẫn từng bước (miễn phí 100%)

Toàn bộ dùng gói **miễn phí**, không cần thẻ ngân hàng. Mọi tài khoản bên dưới nên dùng **cùng một Gmail mới** của bạn.
Các bước có ký hiệu 🔐 là bước bạn phải tự đăng nhập hoặc gõ mật khẩu. Claude không gõ mật khẩu thay bạn.

| Dịch vụ | Dùng để làm gì | Gói miễn phí |
|---|---|---|
| GitHub | Lưu code, chạy tác vụ tạo giọng đọc mỗi đêm | Repo công khai: chạy tác vụ không giới hạn phút |
| Supabase | Tài khoản người học, dữ liệu bài học, admin | 50.000 người dùng/tháng, database 500 MB, tạm dừng nếu 1 tuần không ai dùng |
| Cloudflare Pages | Đưa trang web lên mạng ở `https://banhmiyap.pages.dev` | Miễn phí, không giới hạn lượt truy cập, 500 lần cập nhật/tháng |
| Google Cloud | Nút "Tiếp tục với Google" | Miễn phí, không cần thẻ |
| VieNeu-TTS | Giọng đọc 3 miền | Mã nguồn mở (Apache-2.0), chạy trên GitHub |

> Không bật **Cloudflare R2** và không nâng cấp gói nào: R2 đòi thẻ ngân hàng. App không cần R2 vì giọng đọc nằm ngay trong repo.

---

## 1. GitHub — nơi chứa code 🔐

1. Vào <https://github.com/signup>, tạo tài khoản bằng Gmail mới.
2. Bấm **New repository**:
   - Tên: `banhmiyap`
   - Chọn **Public**: tác vụ tạo giọng đọc chạy miễn phí không giới hạn. Code không chứa bí mật nào.
   - Bấm **Create repository**.
3. Bấm **uploading an existing file**, kéo **toàn bộ nội dung** thư mục `BanhMiYap` vào **trừ** thư mục `github-workflow`, rồi bấm **Commit changes**.
4. Tạo file chạy giọng đọc: trong repo bấm **Add file → Create new file**, gõ tên `.github/workflows/voices.yml`, mở file `github-workflow/voices.yml` trên máy bằng Notepad, copy toàn bộ dán vào, rồi bấm **Commit changes**. (Máy tính không cho Claude ghi thẳng vào thư mục `.github`, nên file nằm tạm ở `github-workflow`.)
   Claude có thể làm bước này giúp bạn trong trình duyệt sau khi bạn đã đăng nhập.

## 2. Supabase — tài khoản và dữ liệu 🔐

1. Vào <https://supabase.com/dashboard>. Đăng nhập **bằng GitHub** (tài khoản vừa tạo) hoặc bằng Gmail mới.
2. **New project**:
   - Tên: `banhmiyap`
   - Đặt mật khẩu database thật mạnh, lưu vào trình quản lý mật khẩu.
   - Region: **Southeast Asia (Singapore)**
   - Gói: **Free**
3. Mở **SQL Editor**:
   - Dán toàn bộ nội dung `supabase/migrations/001_schema.sql` rồi bấm **Run**.
   - Sau đó làm tương tự với `supabase/migrations/002_seed.sql` (76 bài học: 6 bài Làm quen + 70 bài A1–C2, bài kiểm tra đầu vào, nhân vật, huy hiệu, nội dung About me).
   - Rồi chạy lần lượt các file còn lại trong `supabase/migrations/`: `003_mailbox.sql` (hộp thư góp ý), `004_admin_users.sql`
     (admin tạo tài khoản), `005_english_fixes.sql` (sửa tiếng Anh), `006_passwords.sql` (mật khẩu tạm và đổi mật khẩu),
     `007_lesson_updates.sql` (cấp Làm quen cho người mới tinh, nghĩa đen và nghĩa thật của thành ngữ, lời bài học theo từng miền, huy hiệu ghi "Đã tặng Haley…"), `008_admin_edit_learner.sql` (admin sửa XP, chuỗi ngày, vé nghỉ,
     cấp độ, giọng miền, tên, số lần tặng của người học).
4. **Authentication → Sign In / Providers**:
   - **Email**: bật. **Tắt "Confirm email"**. Gói miễn phí không gửi email được cho người lạ, nên người học đăng ký xong là vào học luôn.
     Người học đăng ký được bằng email **hoặc tên đăng nhập** (không cần email thật); tên đăng nhập được lưu dạng
     `ten-dang-nhap@banhmiyap.pages.dev`, nhưng trên web chỉ hiện tên đăng nhập.
   - **Google**: bật ở bước 3 bên dưới.
5. **Authentication → URL Configuration** (làm sau khi có địa chỉ web ở bước 4):
   - **Site URL** = `https://banhmiyap.pages.dev`
   - **Redirect URLs** → **Add URL**: `https://banhmiyap.pages.dev/**` rồi bấm **Save URLs**.
6. **Project Settings → API Keys**, chép 2 thứ:
   - **Project URL**
   - **Publishable key** (khoá công khai, được phép để trong web)
   - **Secret key** chỉ cần nếu muốn có giọng cho cả bài nháp (bước 5). **Không bao giờ** dán khoá này vào web hay gửi qua chat.

## 3. Nút "Tiếp tục với Google" (miễn phí) 🔐

1. Vào <https://console.cloud.google.com> bằng Gmail mới. Tạo project `banhmiyap`. Không cần thêm thẻ.
2. **Google Auth Platform → Branding** (màn hình đăng nhập Google):
   - Chọn **External**. Tên app: `Bánh Mì Yap`. Điền email hỗ trợ và email liên hệ.
   - **Application home page**: `https://banhmiyap.pages.dev/`
   - **Application privacy policy link**: `https://banhmiyap.pages.dev/privacy.html` (Google bắt buộc có trang này mới cho mở công khai).
   - **Authorized domains**: `banhmiyap.pages.dev` và `<mã-project>.supabase.co`.
   - **Không tải logo lên**: có logo thì Google bắt gửi duyệt.
   - Bấm **Save**.
3. **Clients → Create client**:
   - Loại: **Web application**
   - **Authorized redirect URIs**: `https://<mã-project>.supabase.co/auth/v1/callback` (lấy đúng địa chỉ hiện trong Supabase → Providers → Google).
4. **Audience → Publish app → Confirm** để ai có tài khoản Google cũng đăng nhập được (trạng thái chuyển thành **In production**). Chỉ dùng email và hồ sơ cơ bản nên Google không cần xét duyệt.
5. Trong Supabase → **Authentication → Sign In / Providers → Google**:
   - Bật **Enable Sign in with Google**.
   - Dán **Client ID** vào ô **Client IDs** và **Client secret** vào ô của nó.
   - Bấm **Save**, rồi mở lại để chắc công tắc vẫn bật và ô Client ID không trống. (Nếu thiếu, nút Google báo lỗi "provider is not enabled".)

## 4. Cloudflare Pages — đưa web lên mạng 🔐

1. Sửa file `public/config.js` trong repo GitHub (bấm biểu tượng bút chì):
   - `supabaseUrl`: Project URL
   - `supabaseKey`: Publishable key
   - `repoUrl`: `https://github.com/<tên-bạn>/banhmiyap`

   Bấm **Commit**.
2. Vào <https://dash.cloudflare.com/sign-up>, tạo tài khoản bằng Gmail mới. Chọn gói **Free**.
3. **Workers & Pages → Create → Pages → Import an existing Git repository**:
   - Kết nối GitHub (cho phép app **Cloudflare Pages** đọc repo), chọn repo `banhmiyap`, bấm **Begin setup**.
   - **Project name**: `banhmiyap`. Dòng bên dưới sẽ báo địa chỉ, ví dụ `banhmiyap.pages.dev`. **Tên này không đổi được sau khi tạo**; nếu tên đã có người dùng, Cloudflare thêm vài ký tự vào sau.
   - **Production branch**: `main`
   - **Framework preset**: None
   - **Build command**: để trống
   - **Build output directory**: `public`
   - Bấm **Save and Deploy**.
4. Khoảng 1 phút sau web chạy ở `https://banhmiyap.pages.dev`. Quay lại Supabase bước 2.5 và Google bước 3.2 để điền đúng địa chỉ này.

Từ giờ, mỗi lần repo có thay đổi (kể cả giọng đọc mới), Cloudflare tự đưa bản mới lên.

> File `wrangler.jsonc` trong repo dành cho cách khác: chạy bằng **Cloudflare Workers** (Import a repository ở tab Workers, Deploy command `npx wrangler deploy`). Cách đó cho địa chỉ dài hơn, dạng `banhmiyap.<tên-tài-khoản>.workers.dev`. Cloudflare Pages bỏ qua file này.

## 5. Giọng đọc VieNeu-TTS (3 miền)

1. Không cần cài gì thêm: tác vụ tự đọc bài học **đã xuất bản** bằng khoá công khai trong `public/config.js`.
   Muốn có giọng cho cả bài **nháp** (chưa xuất bản), thêm 2 secret trên GitHub: **Settings → Secrets and variables → Actions → New repository secret**:
   - `SUPABASE_URL`: Project URL
   - `SUPABASE_SECRET_KEY`: Secret key của Supabase. Copy bằng **nút copy** cạnh khoá trong Supabase → API Keys (đừng bôi đen chữ, vì bản hiện trên màn hình bị che bằng dấu chấm).

   Nếu secret sai, tác vụ vẫn chạy bằng khoá công khai và ghi cảnh báo trong log.
2. **Actions → Generate voices → Run workflow**. Lần đầu mất khoảng 10–15 phút (881 câu cho 3 miền, có câu dùng chung). Xong là bài học có giọng.
3. Tác vụ tự chạy **mỗi đêm lúc 2 giờ sáng**:
   - Admin thêm hay sửa câu nào thì sáng hôm sau câu đó có giọng.
   - Tác vụ này cũng giữ cho Supabase luôn có hoạt động, nên project không bị tạm dừng.

## 6. Biến tài khoản của bạn thành admin

1. Vào web, bấm **Tiếp tục với Google** bằng Gmail mới. Nên làm sớm: web không bắt xác nhận email, nên người khác có thể đăng ký trước bằng email của bạn.
2. Trong Supabase → **SQL Editor**, chạy câu sau (thay email của bạn). Câu này chỉ cấp quyền khi tài khoản đó đăng nhập qua Google:

   ```sql
   update public.profiles set role = 'admin'
   where id = (select u.id from auth.users u
                 join auth.identities i on i.user_id = u.id and i.provider = 'google'
                where u.email = 'email-cua-ban@gmail.com');
   ```

3. Tải lại web: menu **Admin / Quản trị** xuất hiện. Từ đó bạn cấp quyền admin cho người khác ở mục **Người dùng**.

## 7. Việc cần làm trong Admin

- **Cài đặt**:
  - Dán link **PayPal.me**.
  - Viết trang **About me** (song ngữ).
  - Chọn 2 bài học thử.
- **Người dùng**: khi có người tặng bánh mì qua PayPal, tìm email hoặc tên đăng nhập họ ghi trong lời nhắn rồi bấm **+1**. Huy hiệu, nhân bánh hiếm và tên trên tường cảm ơn tự cập nhật.
- **Sửa người học** (Người dùng → ✏️ Sửa): bạn toàn quyền cộng/trừ XP (tính luôn vào bảng xếp hạng tuần), đặt chuỗi ngày, chuỗi dài nhất,
  vé nghỉ (0–2), cấp độ, giọng miền, tên hiển thị, số lần tặng. Huy hiệu đạt mốc mới được tặng ngay.
- **Quên mật khẩu**: người học bấm "Quên mật khẩu?" ở trang Đăng nhập để nhắn bạn qua Hộp thư (kèm tên đăng nhập và cách liên lạc).
  Bạn kiểm tra đúng là chủ tài khoản, rồi vào **Người dùng → 🔑 Đặt lại** để đặt mật khẩu tạm và gửi riêng cho họ. Họ bị đăng xuất
  khỏi mọi máy, và lần đăng nhập sau phải tự chọn mật khẩu mới. Không ai xem được mật khẩu (kể cả admin): mật khẩu chỉ được lưu
  dưới dạng mã hoá một chiều.
- **Tình trạng giọng**: xem câu nào còn chờ giọng đọc.

## Những giới hạn cần biết (vì miễn phí)

- **Mật khẩu:** web không tự gửi email đặt lại mật khẩu (cần máy chủ gửi mail và tên miền riêng). Thay vào đó admin đặt mật khẩu
  tạm (xem mục 7). Người học vẫn đổi được mật khẩu bất cứ lúc nào trong Hồ sơ → Mật khẩu.
- **Supabase tạm dừng** project sau 1 tuần không có hoạt động. Tác vụ giọng đọc chạy hằng đêm đã giữ cho project hoạt động.
- **Giọng câu mới không có ngay:** câu mới có giọng sau lượt tạo giọng tiếp theo (mỗi đêm, hoặc bấm chạy tay).
- **Miền Trung** chỉ có 1 giọng nữ và 1 giọng nam trong VieNeu-TTS.
- **Địa chỉ web** dạng `*.pages.dev` là miễn phí. Tên miền riêng (vd `.com`) thì phải trả tiền mỗi năm.
