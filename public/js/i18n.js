// Interface text in English and Vietnamese. Lesson content carries its own EN/VI fields.
const STR = {
  en: {
    tagline: 'Learn to speak Vietnamese — one crunchy bite at a time.',
    sub: 'Real conversations from A1 to C2, three regional accents, culture in every lesson. Free for everyone.',
    try_new: "I'm brand new", try_new_sub: 'Try a beginner lesson (A1)',
    try_adv: 'I already speak Vietnamese', try_adv_sub: 'Try an advanced lesson (C1)',
    pick_accent: 'Which accent do you want to hear?',
    north: 'North', central: 'Central', south: 'South',
    north_city: 'Hà Nội', central_city: 'Huế · Đà Nẵng', south_city: 'Sài Gòn',
    sign_in: 'Sign in', sign_up: 'Create account', sign_out: 'Sign out',
    feat_regions: '3 regional accents', feat_regions_sub: 'Every line voiced in Northern, Central, and Southern accents.',
    feat_culture: 'Culture in every lesson', feat_culture_sub: 'Tết, food, family, and idioms — woven into each lesson.',
    feat_game: 'XP, streaks & badges', feat_game_sub: 'A little every day keeps your bánh mì warm.',
    feat_free: 'Free', feat_free_sub: 'Every lesson, free for everyone.',
    learn: 'Learn', culture: 'Culture', leaderboard: 'Leaderboard', profile: 'Profile', admin: 'Admin',
    level: 'Level', levels: 'Levels', coming_soon: 'More lessons for this level are on the way.',
    start: 'Start', review: 'Review', next_up: 'Next up', done: 'Done',
    streak: 'day streak', xp: 'XP', daily_goal: 'Daily goal', today: 'Today',
    check: 'Check', continue: 'Continue', skip: 'Skip', close: 'Close',
    correct: ['Nice!', 'Chuẩn rồi!', 'Great job!', 'You got it!'],
    wrong: 'Not quite — the answer is:', listen_again: 'Listen again', tap_words: 'Tap the words in order',
    choose_meaning: 'What does this mean?', choose_vi: 'Choose the Vietnamese', what_heard: 'What did you hear?',
    build_sentence: 'Build the sentence', culture_q: 'Culture question', new_phrase: 'New phrase',
    audio_soon: 'Audio coming soon', play: 'Play',
    lesson_done: 'Lesson complete!', you_got: 'Correct answers', xp_gained: 'XP earned',
    new_badge: 'New badge!', demo_done_cta: 'Create a free account to keep this XP and keep going.',
    back_to_path: 'Back to lessons', next_lesson: 'Next lesson', culture_card: 'Culture card',
    quit_lesson: 'Leave this lesson? Your answers so far will not be saved.', leave: 'Leave', stay: 'Stay',
    email: 'Email', password: 'Password', password_again: 'Repeat password', login_id: 'Email or username', login_id_hint: 'Use your email, or make up a username (3–30 letters or numbers, no spaces). No real email needed.', name: 'Your name', with_google: 'Continue with Google',
    or: 'or', no_account: 'No account yet?', have_account: 'Already have an account?',
    pw_hint: 'At least 8 characters. There is no way to reset a forgotten password, so keep it somewhere safe — or use Google.',
    signed_in_as: 'Signed in as', demo_saved: 'Your demo lesson XP was added to your account.',
    settings_saved: 'Saved.', delete_account: 'Delete my account',
    delete_confirm: 'Delete your account and all your progress? This cannot be undone.', delete: 'Delete', cancel: 'Cancel',
    accent: 'Accent', ui_lang: 'App language', goal_min: 'XP per day', show_lb: 'Show me on the leaderboard',
    avatar: 'Avatar', badges: 'Badges', stats: 'Stats', lessons_done: 'Lessons completed', best_streak: 'Best streak',
    this_week: 'This week', lb_empty: 'No one has earned XP this week yet — be the first!',
    culture_locked: 'Finish the lesson to unlock this card.', you: 'you',
    loading: 'Loading…', error: 'Something went wrong. Please try again.',
    not_configured: 'This copy of Bánh Mì Yap is not connected to a database yet (see docs/SETUP.md).',
    blocked: 'This account is blocked. Contact the site admin.',
    save: 'Save', saving: 'Saving…',
    announcement: 'News',
    part1: 'Part 1 · Words & phrases', part2: 'Part 2 · Sample conversation', part3: 'Part 3 · Speaking', part4: 'Part 4 · Practice', part5: 'Part 5 · Role-play & culture', part6: 'Part 6 · Fix your mistakes',
    part6_sub: 'Let\'s try the ones you missed one more time.',
    dialogue: 'Listen to the conversation', play_all: 'Play all', show_en: 'Show English', hide_en: 'Hide English',
    comprehension: 'Check your understanding', speak: 'Listen and repeat', speak_sub: 'Listen, say it out loud, then record yourself to compare.',
    record: 'Record myself', stop_rec: 'Stop', my_voice: 'My voice', mic_blocked: 'Microphone not available — just say it out loud.',
    sounds_good: 'Sounds close!', try_again: 'Try once more',
    roleplay: 'Role-play', face_meter: 'Face meter', better_reply: 'A better reply:',
    lesson_minutes: 'min', placement: 'Placement test', placement_cta: 'Not sure of your level? Take the 10-minute placement test',
    placement_intro: 'Up to 24 short questions, from beginner (A1) to mastery (C2). The test stops when the questions get too hard — no stress, no XP at stake.',
    placement_result: 'Your level', placement_start_here: 'Start learning at this level', placement_retake: 'Take the test again',
    level_names: 'A1 Beginner · A2 Elementary · B1 Intermediate · B2 Upper-intermediate · C1 Advanced · C2 Mastery',
    goal_lessons: 'lessons a day',
    footer: 'Made with 🥖 for everyone learning Vietnamese. Voices: VieNeu-TTS (Apache-2.0).',
  },
  vi: {
    tagline: 'Học nói tiếng Việt — từng miếng giòn rụm.',
    sub: 'Hội thoại thật từ A1 đến C2, giọng ba miền, văn hoá trong từng bài. Miễn phí cho mọi người.',
    try_new: 'Mình mới bắt đầu', try_new_sub: 'Học thử bài cho người mới (A1)',
    try_adv: 'Mình đã biết tiếng Việt', try_adv_sub: 'Học thử bài nâng cao (C1)',
    pick_accent: 'Bạn muốn nghe giọng miền nào?',
    north: 'Bắc', central: 'Trung', south: 'Nam',
    north_city: 'Hà Nội', central_city: 'Huế · Đà Nẵng', south_city: 'Sài Gòn',
    sign_in: 'Đăng nhập', sign_up: 'Tạo tài khoản', sign_out: 'Đăng xuất',
    feat_regions: 'Giọng 3 miền', feat_regions_sub: 'Mỗi câu đều có giọng Bắc, Trung và Nam.',
    feat_culture: 'Văn hoá trong bài', feat_culture_sub: 'Tết, ẩm thực, gia đình, thành ngữ — lồng trong từng bài.',
    feat_game: 'XP, chuỗi ngày & huy hiệu', feat_game_sub: 'Mỗi ngày một chút cho ổ bánh mì luôn nóng.',
    feat_free: 'Miễn phí', feat_free_sub: 'Mọi bài học đều miễn phí cho mọi người.',
    learn: 'Học', culture: 'Văn hoá', leaderboard: 'Bảng xếp hạng', profile: 'Hồ sơ', admin: 'Quản trị',
    level: 'Cấp độ', levels: 'Cấp độ', coming_soon: 'Các bài tiếp theo của cấp này sắp ra mắt.',
    start: 'Bắt đầu', review: 'Ôn lại', next_up: 'Bài tiếp theo', done: 'Đã xong',
    streak: 'ngày liên tiếp', xp: 'XP', daily_goal: 'Mục tiêu ngày', today: 'Hôm nay',
    check: 'Kiểm tra', continue: 'Tiếp tục', skip: 'Bỏ qua', close: 'Đóng',
    correct: ['Giỏi quá!', 'Chuẩn rồi!', 'Tuyệt vời!', 'Đúng rồi!'],
    wrong: 'Chưa đúng — đáp án là:', listen_again: 'Nghe lại', tap_words: 'Chạm vào các từ theo đúng thứ tự',
    choose_meaning: 'Câu này nghĩa là gì?', choose_vi: 'Chọn câu tiếng Việt', what_heard: 'Bạn nghe thấy gì?',
    build_sentence: 'Ghép câu', culture_q: 'Câu hỏi văn hoá', new_phrase: 'Câu mới',
    audio_soon: 'Giọng đọc sắp có', play: 'Nghe',
    lesson_done: 'Xong bài rồi!', you_got: 'Số câu đúng', xp_gained: 'XP nhận được',
    new_badge: 'Huy hiệu mới!', demo_done_cta: 'Tạo tài khoản miễn phí để giữ XP này và học tiếp.',
    back_to_path: 'Về danh sách bài', next_lesson: 'Bài tiếp theo', culture_card: 'Thẻ văn hoá',
    quit_lesson: 'Rời bài học? Các câu đã làm sẽ không được lưu.', leave: 'Rời bài', stay: 'Ở lại',
    email: 'Email', password: 'Mật khẩu', password_again: 'Nhập lại mật khẩu', login_id: 'Email hoặc tên đăng nhập', login_id_hint: 'Dùng email, hoặc tự đặt một tên đăng nhập (3–30 chữ cái hoặc số, không dấu cách). Không cần email thật.', name: 'Tên của bạn', with_google: 'Tiếp tục với Google',
    or: 'hoặc', no_account: 'Chưa có tài khoản?', have_account: 'Đã có tài khoản?',
    pw_hint: 'Ít nhất 8 ký tự. Quên mật khẩu thì không lấy lại được, nên hãy lưu cẩn thận — hoặc dùng Google.',
    signed_in_as: 'Đang đăng nhập:', demo_saved: 'XP của bài học thử đã được cộng vào tài khoản.',
    settings_saved: 'Đã lưu.', delete_account: 'Xoá tài khoản',
    delete_confirm: 'Xoá tài khoản và toàn bộ tiến độ học? Không thể hoàn tác.', delete: 'Xoá', cancel: 'Huỷ',
    accent: 'Giọng miền', ui_lang: 'Ngôn ngữ giao diện', goal_min: 'XP mỗi ngày', show_lb: 'Hiện tên tôi trên bảng xếp hạng',
    avatar: 'Ảnh đại diện', badges: 'Huy hiệu', stats: 'Thống kê', lessons_done: 'Bài đã học', best_streak: 'Chuỗi dài nhất',
    this_week: 'Tuần này', lb_empty: 'Tuần này chưa ai có XP — bạn hãy là người đầu tiên!',
    culture_locked: 'Học xong bài để mở thẻ này.', you: 'bạn',
    loading: 'Đang tải…', error: 'Có lỗi xảy ra. Bạn thử lại nhé.',
    not_configured: 'Bản Bánh Mì Yap này chưa kết nối database (xem docs/SETUP.md).',
    blocked: 'Tài khoản này đã bị khoá. Vui lòng liên hệ quản trị viên.',
    save: 'Lưu', saving: 'Đang lưu…',
    announcement: 'Thông báo',
    part1: 'Phần 1 · Từ & câu mới', part2: 'Phần 2 · Hội thoại mẫu', part3: 'Phần 3 · Luyện nói', part4: 'Phần 4 · Luyện tập', part5: 'Phần 5 · Nhập vai & văn hoá', part6: 'Phần 6 · Sửa lỗi',
    part6_sub: 'Mình làm lại những câu vừa sai nhé.',
    dialogue: 'Nghe đoạn hội thoại', play_all: 'Nghe cả đoạn', show_en: 'Hiện tiếng Anh', hide_en: 'Ẩn tiếng Anh',
    comprehension: 'Hiểu đoạn hội thoại', speak: 'Nghe và nói theo', speak_sub: 'Nghe, nói to lên, rồi ghi âm giọng mình để so sánh.',
    record: 'Ghi âm giọng tôi', stop_rec: 'Dừng', my_voice: 'Giọng của tôi', mic_blocked: 'Không dùng được micro — bạn cứ nói to lên nhé.',
    sounds_good: 'Nghe giống rồi!', try_again: 'Thử lại lần nữa',
    roleplay: 'Nhập vai', face_meter: 'Thước đo thể diện', better_reply: 'Câu đáp tốt hơn:',
    lesson_minutes: 'phút', placement: 'Bài kiểm tra đầu vào', placement_cta: 'Chưa biết mình ở cấp nào? Làm bài kiểm tra 10 phút',
    placement_intro: 'Tối đa 24 câu ngắn, từ người mới (A1) đến thành thạo (C2). Bài dừng khi câu hỏi quá khó với bạn — thoải mái, không tính XP.',
    placement_result: 'Cấp độ của bạn', placement_start_here: 'Bắt đầu học ở cấp này', placement_retake: 'Làm lại bài kiểm tra',
    level_names: 'A1 Mới bắt đầu · A2 Sơ cấp · B1 Trung cấp · B2 Trung cao cấp · C1 Nâng cao · C2 Thành thạo',
    goal_lessons: 'bài mỗi ngày',
    footer: 'Làm bằng 🥖 cho mọi người học tiếng Việt. Giọng đọc: VieNeu-TTS (Apache-2.0).',
  },
};

let saved = null;
try { saved = localStorage.getItem('bmy.lang'); } catch { /* storage may be blocked */ }
let lang = saved || ((navigator.language || '').toLowerCase().startsWith('vi') ? 'vi' : 'en');
if (!STR[lang]) lang = 'en';

export function getLang() { return lang; }
export function setLang(l) {
  if (!STR[l]) return;
  lang = l;
  document.documentElement.lang = l;
  try { localStorage.setItem('bmy.lang', l); } catch { /* ignore */ }
}
/** Interface string. */
export function t(key) { return STR[lang][key] ?? STR.en[key] ?? key; }
/** Bilingual label as a DOM node: the chosen language on top, the other one small underneath. */
export function b(key) { return bi(STR[lang][key] ?? STR.en[key] ?? key, STR[lang === 'en' ? 'vi' : 'en'][key]); }
/** Bilingual node from two strings (English, Vietnamese). */
export function bie(en, vi) { return lang === 'en' ? bi(en, vi) : bi(vi, en); }
function bi(primary, secondary) {
  const span = document.createElement('span');
  span.className = 'bi';
  const p = document.createElement('span');
  p.className = 'bi-p';
  p.textContent = Array.isArray(primary) ? primary[0] : primary;
  span.append(p);
  const sec = Array.isArray(secondary) ? secondary[0] : secondary;
  if (sec && sec !== p.textContent) {
    const s = document.createElement('span');
    s.className = 'bi-s';
    s.lang = lang === 'en' ? 'vi' : 'en';
    s.textContent = sec;
    span.append(s);
  }
  return span;
}
/** Bilingual node for a content field: trb(row, 'title') shows title_en and title_vi. */
export function trb(row, field) { return row ? bie(row[`${field}_en`] || '', row[`${field}_vi`] || '') : ''; }
/** Pick the EN or VI field of a content row: tr(row, 'title') → row.title_en / row.title_vi. */
export function tr(row, field) {
  if (!row) return '';
  return row[`${field}_${lang}`] || row[`${field}_en`] || row[`${field}_vi`] || '';
}
document.documentElement.lang = lang;
