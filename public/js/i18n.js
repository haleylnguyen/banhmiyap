// Interface text in English and Vietnamese. Lesson content carries its own EN/VI fields.
const STR = {
  en: {
    tagline: 'Learn to speak Vietnamese — one crunchy bite at a time.',
    sub: 'Real, everyday conversations from A1 to C2, in the regional accent you choose, with a little culture tucked into every lesson. Free for everyone. 💛',
    try_new: "I'm brand new", try_new_sub: 'Start from zero: sounds, tones and your first hello',
    try_adv: 'I already speak Vietnamese', try_adv_sub: 'Try an advanced lesson (C1)',
    pick_accent: 'Which accent would you like to learn?',
    north: 'North', central: 'Central', south: 'South',
    north_city: 'Hà Nội', central_city: 'Huế · Đà Nẵng', south_city: 'Sài Gòn',
    sign_in: 'Sign in', sign_up: 'Create account', sign_out: 'Sign out',
    feat_regions: '3 regional accents, your choice', feat_regions_sub: 'Choose Northern, Central or Southern. Every lesson then speaks your accent and teaches the words people there use, like \'Đi mô rứa?\' in Huế.',
    feat_culture: 'Culture in every lesson', feat_culture_sub: 'Tết, food, family, and idioms, tucked into every lesson like the fillings in a bánh mì.',
    feat_game: 'XP, streaks & badges', feat_game_sub: 'A little every day keeps your bánh mì warm and crispy.',
    feat_free: 'Free', feat_free_sub: 'Every lesson is free, for everyone.',
    learn: 'Learn', culture: 'Culture', leaderboard: 'Leaderboard', profile: 'Profile', admin: 'Admin',
    level: 'Level', levels: 'Levels', coming_soon: 'More lessons for this level are in the oven right now. Check back soon! 🥖',
    start: 'Start', review: 'Review', next_up: 'Next up', done: 'Done',
    streak: 'day streak', xp: 'XP', daily_goal: 'Daily goal', today: 'Today',
    check: 'Check', continue: 'Continue', skip: 'Skip', close: 'Close',
    correct: ['Nice!', 'Chuẩn rồi!', 'Great job!', 'You got it!'],
    wrong: 'Not quite! Here\'s the answer:', listen_again: 'Listen again', tap_words: 'Tap the words in order',
    choose_meaning: 'What does this mean?', choose_vi: 'Choose the Vietnamese', what_heard: 'What did you hear?',
    build_sentence: 'Build the sentence', build_word: 'Build the word', play_slow: 'Play slowly', starter: 'Starter', how_it_works: 'How does this work?', word_for_word: 'Word for word', real_meaning: 'What it really means', culture_q: 'Culture question', new_phrase: 'New phrase',
    audio_soon: 'The voice for this line is on its way', play: 'Play',
    lesson_done: 'You did it — lesson complete!', you_got: 'Correct answers', xp_gained: 'XP earned',
    new_badge: 'New badge!', demo_done_cta: 'Create a free account to keep your XP and pick up right where you left off.',
    back_to_path: 'Back to lessons', next_lesson: 'Next lesson', culture_card: 'Culture card',
    quit_lesson: 'Leaving already? Your answers in this lesson won\'t be saved, but you can start it again whenever you like.', quit_lesson_saved: 'Taking a little break? I\'ll keep your place, so next time you\'ll pick up right where you left off. 🔖', leave: 'Leave', stay: 'Stay',
    email: 'Email', password: 'Password', password_again: 'Repeat password', login_id: 'Email or username', name: 'Your name', with_google: 'Continue with Google',
    or: 'or', no_account: 'No account yet?', have_account: 'Already have an account?',
    pw_hint: 'At least 8 characters. If you ever forget it, send me a note and I\'ll set a temporary one for you.',
    signed_in_as: 'Signed in as', demo_saved: 'The XP from your trial lesson is in your account now. What a great start! 🎉',
    settings_saved: 'Saved! 💛', delete_account: 'Delete my account',
    delete_confirm: 'Delete your account and all your progress? Once it\'s deleted, it can\'t be brought back.', delete: 'Delete', cancel: 'Cancel',
    accent: 'Accent', ui_lang: 'Website language', goal_min: 'XP per day', show_lb: 'Show me on the leaderboard',
    avatar: 'Avatar', badges: 'Badges', stats: 'Stats', lessons_done: 'Lessons completed', best_streak: 'Best streak',
    this_week: 'This week', lb_empty: 'The leaderboard is still empty this week. Want to be the first name up here? 🥇',
    culture_locked: 'Finish this lesson and this card is yours! 🏮', you: 'you',
    loading: 'Loading…', error: 'Oops, something didn\'t work. Could you try again?',
    not_configured: 'This copy of Bánh Mì Yap is not connected to a database yet (see docs/SETUP.md).',
    blocked: 'This account is paused right now. If you think it\'s a mistake, send me a note through the mailbox.',
    save: 'Save', saving: 'Saving…',
    announcement: 'News',
    part1: 'Part 1 · Words & phrases', part2: 'Part 2 · Sample conversation', part3: 'Part 3 · Speaking', part4: 'Part 4 · Practice', part5: 'Part 5 · Role-play & culture', part6: 'Part 6 · Fix your mistakes',
    part6_sub: 'Let\'s try the ones you missed one more time.',
    dialogue: 'Listen to the conversation', play_all: 'Play all', show_en: 'Show English', hide_en: 'Hide English',
    comprehension: 'Did you catch that?', speak: 'Listen and repeat', speak_sub: 'Listen, then say it out loud. Want to hear yourself? Record and compare with the model.',
    record: 'Record myself', stop_rec: 'Stop', my_voice: 'Your voice', mic_blocked: 'I can\'t reach your microphone, but that\'s okay — just say it out loud! 🗣️',
    sounds_good: 'Sounds close!', try_again: 'Try once more',
    roleplay: 'Role-play', face_meter: 'Face meter', better_reply: 'A better reply:',
    lesson_minutes: 'min', placement: 'Placement test', placement_cta: 'Not sure where to start? Take a quick 10-minute placement test',
    placement_intro: 'Up to 24 short questions, from beginner (A1) to mastery (C2). The test stops once the questions get too tricky, so there\'s no stress and no XP on the line. Just do your best! 💛',
    placement_result: 'Your level', placement_start_here: 'Start learning at this level', placement_retake: 'Take the test again',
    level_names: 'Starter (from zero) · A1 Beginner · A2 Elementary · B1 Intermediate · B2 Upper-intermediate · C1 Advanced · C2 Mastery',
    goal_lessons: 'lessons a day',
    footer: 'Made with 💛 and, of course, 🥖 for everyone who loves Vietnam and Vietnamese. Voices: VieNeu-TTS (Apache-2.0).',
  },
  vi: {
    tagline: 'Học nói tiếng Việt — từng miếng giòn rụm.',
    sub: 'Những cuộc trò chuyện đời thường từ A1 đến C2, theo đúng giọng miền bạn chọn, bài nào cũng có chút văn hoá Việt. Miễn phí cho tất cả mọi người. 💛',
    try_new: 'Mình mới bắt đầu', try_new_sub: 'Bắt đầu từ con số 0: âm, thanh điệu và lời chào đầu tiên',
    try_adv: 'Mình đã biết tiếng Việt', try_adv_sub: 'Học thử bài nâng cao (C1)',
    pick_accent: 'Bạn muốn học giọng miền nào?',
    north: 'Bắc', central: 'Trung', south: 'Nam',
    north_city: 'Hà Nội', central_city: 'Huế · Đà Nẵng', south_city: 'Sài Gòn',
    sign_in: 'Đăng nhập', sign_up: 'Tạo tài khoản', sign_out: 'Đăng xuất',
    feat_regions: '3 giọng miền, tùy bạn chọn', feat_regions_sub: 'Bạn chọn giọng Bắc, Trung hay Nam, cả bài học sẽ nói đúng giọng và dạy đúng từ người miền đó hay dùng, như \'Đi mô rứa?\' ở Huế.',
    feat_culture: 'Văn hoá trong bài', feat_culture_sub: 'Tết, món ăn, gia đình, thành ngữ… được kẹp vào từng bài như nhân trong ổ bánh mì.',
    feat_game: 'XP, chuỗi ngày & huy hiệu', feat_game_sub: 'Mỗi ngày học một chút là ổ bánh mì của bạn ấm nóng, giòn rụm.',
    feat_free: 'Miễn phí', feat_free_sub: 'Bài học nào cũng miễn phí, cho tất cả mọi người.',
    learn: 'Học', culture: 'Văn hoá', leaderboard: 'Bảng xếp hạng', profile: 'Hồ sơ', admin: 'Quản trị',
    level: 'Cấp độ', levels: 'Cấp độ', coming_soon: 'Các bài tiếp theo của cấp này đang được nướng nè. Bạn quay lại sớm nhé! 🥖',
    start: 'Bắt đầu', review: 'Ôn lại', next_up: 'Bài tiếp theo', done: 'Đã xong',
    streak: 'ngày liên tiếp', xp: 'XP', daily_goal: 'Mục tiêu ngày', today: 'Hôm nay',
    check: 'Kiểm tra', continue: 'Tiếp tục', skip: 'Bỏ qua', close: 'Đóng',
    correct: ['Giỏi quá!', 'Chuẩn rồi!', 'Tuyệt vời!', 'Đúng rồi!'],
    wrong: 'Chưa đúng xíu thôi! Đáp án nè:', listen_again: 'Nghe lại', tap_words: 'Chạm vào các từ theo đúng thứ tự',
    choose_meaning: 'Câu này nghĩa là gì?', choose_vi: 'Chọn câu tiếng Việt', what_heard: 'Bạn nghe thấy gì?',
    build_sentence: 'Ghép câu', build_word: 'Ghép chữ', play_slow: 'Nghe chậm', starter: 'Làm quen', how_it_works: 'Làm bài này thế nào?', word_for_word: 'Nghĩa đen (từng chữ)', real_meaning: 'Nghĩa thật sự', culture_q: 'Câu hỏi văn hoá', new_phrase: 'Câu mới',
    audio_soon: 'Giọng đọc câu này sắp có rồi nè', play: 'Nghe',
    lesson_done: 'Bạn làm được rồi — xong bài rồi nè!', you_got: 'Số câu đúng', xp_gained: 'XP nhận được',
    new_badge: 'Huy hiệu mới!', demo_done_cta: 'Tạo tài khoản miễn phí để giữ XP này và học tiếp từ chỗ bạn đang dừng nhé.',
    back_to_path: 'Về danh sách bài', next_lesson: 'Bài tiếp theo', culture_card: 'Thẻ văn hoá',
    quit_lesson: 'Bạn muốn rời bài à? Các câu đã làm trong bài này sẽ không được lưu, nhưng bạn có thể học lại bất cứ lúc nào bạn muốn.', quit_lesson_saved: 'Nghỉ một chút hả? Mình giữ chỗ cho bạn rồi, lần sau vào là học tiếp đúng chỗ đang dừng nha. 🔖', leave: 'Rời bài', stay: 'Ở lại học tiếp',
    email: 'Email', password: 'Mật khẩu', password_again: 'Nhập lại mật khẩu', login_id: 'Email hoặc tên đăng nhập', name: 'Tên của bạn', with_google: 'Tiếp tục với Google',
    or: 'hoặc', no_account: 'Chưa có tài khoản?', have_account: 'Đã có tài khoản?',
    pw_hint: 'Ít nhất 8 ký tự. Lỡ quên thì nhắn mình, mình sẽ đặt cho bạn một mật khẩu tạm.',
    signed_in_as: 'Đang đăng nhập:', demo_saved: 'XP từ bài học thử đã vào tài khoản của bạn rồi. Khởi đầu tuyệt lắm! 🎉',
    settings_saved: 'Lưu rồi nè! 💛', delete_account: 'Xoá tài khoản',
    delete_confirm: 'Xoá tài khoản và toàn bộ tiến độ học của bạn? Xoá rồi thì không lấy lại được đâu nhé.', delete: 'Xoá', cancel: 'Huỷ',
    accent: 'Giọng miền', ui_lang: 'Ngôn ngữ của website', goal_min: 'XP mỗi ngày', show_lb: 'Cho tên bạn hiện trên bảng xếp hạng',
    avatar: 'Ảnh đại diện', badges: 'Huy hiệu', stats: 'Thống kê', lessons_done: 'Bài đã học', best_streak: 'Chuỗi dài nhất',
    this_week: 'Tuần này', lb_empty: 'Tuần này bảng xếp hạng vẫn còn trống trơn. Bạn có muốn là cái tên đầu tiên không? 🥇',
    culture_locked: 'Học xong bài này là thẻ này thuộc về bạn nhé! 🏮', you: 'bạn',
    loading: 'Đang tải…', error: 'Ối, có gì đó chưa chạy được. Bạn thử lại giúp mình nhé!',
    not_configured: 'Bản Bánh Mì Yap này chưa kết nối database (xem docs/SETUP.md).',
    blocked: 'Tài khoản này đang tạm khoá. Nếu bạn nghĩ có nhầm lẫn, nhắn mình qua hộp thư nhé.',
    save: 'Lưu', saving: 'Đang lưu…',
    announcement: 'Thông báo',
    part1: 'Phần 1 · Từ & câu mới', part2: 'Phần 2 · Hội thoại mẫu', part3: 'Phần 3 · Luyện nói', part4: 'Phần 4 · Luyện tập', part5: 'Phần 5 · Nhập vai & văn hoá', part6: 'Phần 6 · Sửa lỗi',
    part6_sub: 'Mình làm lại những câu vừa sai nhé.',
    dialogue: 'Nghe đoạn hội thoại', play_all: 'Nghe cả đoạn', show_en: 'Hiện tiếng Anh', hide_en: 'Ẩn tiếng Anh',
    comprehension: 'Bạn nghe hiểu không nè?', speak: 'Nghe và nói theo', speak_sub: 'Nghe rồi nói to theo nhé. Muốn nghe lại giọng mình thì ghi âm rồi so với câu mẫu.',
    record: 'Ghi âm giọng bạn', stop_rec: 'Dừng', my_voice: 'Giọng của bạn', mic_blocked: 'Mình chưa mở được micro của bạn, nhưng không sao đâu — bạn cứ nói to lên nhé! 🗣️',
    sounds_good: 'Nghe giống rồi!', try_again: 'Thử lại lần nữa',
    roleplay: 'Nhập vai', face_meter: 'Thước đo thể diện', better_reply: 'Câu đáp tốt hơn:',
    lesson_minutes: 'phút', placement: 'Bài kiểm tra đầu vào', placement_cta: 'Chưa biết nên bắt đầu từ đâu? Làm bài kiểm tra nhanh 10 phút nhé',
    placement_intro: 'Tối đa 24 câu ngắn, từ người mới (A1) đến thành thạo (C2). Khi câu hỏi khó quá thì bài tự dừng, nên bạn cứ thoải mái, không tính XP gì hết. Cứ làm hết sức mình là được nha! 💛',
    placement_result: 'Cấp độ của bạn', placement_start_here: 'Bắt đầu học ở cấp này', placement_retake: 'Làm lại bài kiểm tra',
    level_names: 'Làm quen (từ con số 0) · A1 Mới bắt đầu · A2 Sơ cấp · B1 Trung cấp · B2 Trung cao cấp · C1 Nâng cao · C2 Thành thạo',
    goal_lessons: 'bài mỗi ngày',
    footer: 'Làm bằng 💛 và tất nhiên là cả 🥖 nữa, cho những ai yêu Việt Nam và tiếng Việt. Giọng đọc: VieNeu-TTS (Apache-2.0).',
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
// A missing key never shows up as raw text (e.g. an old page still running after an update): fall back to the
// other language, then to nothing.
function look(key) {
  const v = STR[lang][key] ?? STR.en[key] ?? STR.vi[key];
  if (v === undefined) console.warn('Missing text:', key);
  return v ?? '';
}
export function t(key) { return look(key); }
/** Bilingual label as a DOM node: the chosen language on top, the other one small underneath. */
export function b(key) { return bi(look(key), STR[lang === 'en' ? 'vi' : 'en'][key]); }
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
