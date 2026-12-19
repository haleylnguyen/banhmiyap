# A0 — Starter · Làm quen. For people who have never heard or read Vietnamese: the six tones, the vowels with hats and
# hooks, the tricky consonants, how letters and a tone mark make one word, numbers, tiny polite words and who's who.
# Every lesson stays conversational: it ends with a little dialogue and the learner says real sentences out loud.
# Loaded by scripts/make-course.py. These lessons are written out exercise by exercise (STARTER["key"] = [...]),
# and their wording is regional by hand (R(North, Central, South)) — the automatic regional wording is off for them.
#
# A "build" exercise with "parts" builds one word from letters and a tone mark; a tone mark is a combining accent:
#   \u0301 sắc (rising)  \u0300 huyền (falling)  \u0309 hỏi (dipping)  \u0303 ngã (broken)  \u0323 nặng (heavy)

SAC, HUYEN, HOI, NGA, NANG = "\u0301", "\u0300", "\u0309", "\u0303", "\u0323"
NHE0 = R("nhé", "nghe", "nha")
CAMON0 = R("Cảm ơn!", "Cảm ơn!", "Cám ơn!")


def X(kind, part, **data):
    data["part"] = part
    return {"kind": kind, "data": data}


def LEARN(vi, en, sp="lan", note_en="", note_vi=""):
    d = {"vi": vi, "en": en, "speaker": sp}
    if note_en:
        d["note_en"], d["note_vi"] = note_en, note_vi
    return X("learn", 1, **d)


def HEAR(options, answer, part=1, sp="lan"):
    return X("listen", part, options=options, answer=answer, speaker=sp)


def SPELL(en, word, parts, extra, sp="lan"):
    """Build one word from letters and a tone mark (the screen shows the word as it grows)."""
    return X("build", 4, en=en, vi=word, parts=parts, extra=extra, speaker=sp)


def WORDS(en, vi, extra, sp="lan"):
    return X("build", 4, en=en, vi=vi, extra=extra, speaker=sp)


UNITS_MORE += [
  {"level": "A0", "code": "A0-1", "emoji": "🌱", "title_en": "Sounds of Vietnamese", "title_vi": "Âm thanh tiếng Việt",
   "description_en": "Never heard Vietnamese before? Start here: tones, vowels and the tricky consonants, one small bite at a time.",
   "description_vi": "Chưa từng nghe tiếng Việt? Bắt đầu từ đây: thanh điệu, nguyên âm và phụ âm khó, từng miếng nhỏ một.",
   "lessons": [
    {"key": "starter_tones", "code": "A0-1.1", "title_en": "Hello & the six tones", "title_vi": "Xin chào & sáu thanh điệu",
     "intro_en": "Say your first hello and hear how one sound becomes six different words.", "intro_vi": "Nói lời chào đầu tiên và nghe một âm biến thành sáu từ khác nhau."},
    {"key": "starter_vowels", "code": "A0-1.2", "title_en": "Vowels with hats and hooks", "title_vi": "Nguyên âm có mũ, có móc",
     "intro_en": "Meet ă, â, ê, ô, ơ and ư, and call out to a friend.", "intro_vi": "Làm quen với ă, â, ê, ô, ơ, ư và gọi bạn mình."},
    {"key": "starter_consonants", "code": "A0-1.3", "title_en": "Tricky consonants", "title_vi": "Phụ âm khó",
     "intro_en": "đ, ng, nh, kh, ph, th and friends, then order a bowl of phở.", "intro_vi": "đ, ng, nh, kh, ph, th và các bạn, rồi gọi một tô phở."}]},
  {"level": "A0", "code": "A0-2", "emoji": "🥖", "title_en": "First words", "title_vi": "Những câu đầu tiên",
   "description_en": "Build words from letters, count to ten, say thank you, and call people the Vietnamese way.",
   "description_vi": "Ghép chữ thành từ, đếm đến mười, nói cảm ơn và xưng hô kiểu Việt.",
   "lessons": [
    {"key": "starter_build", "code": "A0-2.1", "title_en": "Build a word", "title_vi": "Ghép chữ thành tiếng",
     "intro_en": "Letters plus one tone mark make a word. Build your way to bánh mì!", "intro_vi": "Chữ cái cộng một dấu là thành một tiếng. Ghép tới bánh mì luôn!"},
    {"key": "starter_numbers", "code": "A0-2.2", "title_en": "Numbers & tiny words", "title_vi": "Con số & những câu nhỏ",
     "intro_en": "Count to ten, say yes, no, thank you and sorry.", "intro_vi": "Đếm đến mười, nói có, không, cảm ơn và xin lỗi."},
    {"key": "starter_people", "code": "A0-2.3", "title_en": "Who's who: anh, chị, em", "title_vi": "Xưng hô: anh, chị, em",
     "intro_en": "Call people like family, the way every Vietnamese person does.", "intro_vi": "Gọi nhau như người trong nhà, đúng kiểu người Việt."}]},
]


# ---------------------------------------------------------------- A0-1.1 tones
STARTER["starter_tones"] = dict(xp=20, exercises=[
  LEARN("Xin chào!", "Hello!", "lan",
        "Your very first Vietnamese words! 'Xin chào' works with anyone, at any time of day.",
        "Những chữ tiếng Việt đầu tiên của bạn! 'Xin chào' nói với ai, lúc nào cũng được."),
  LEARN("ma", "ghost · level tone (ngang)", "lan",
        "Vietnamese has six tones: the same sound said six ways makes six different words. Start with the level one: no mark, keep your voice steady, like singing one note.",
        "Tiếng Việt có sáu thanh: cùng một âm, nói sáu cách là sáu từ khác nhau. Bắt đầu với thanh ngang: không dấu, giữ giọng đều như hát một nốt."),
  LEARN("má", "mom (in the South) · rising tone (sắc)", "lan",
        "The mark goes up, and so does your voice, like asking 'huh?'.", "Dấu đi lên thì giọng cũng đi lên, giống khi hỏi 'hả?'."),
  LEARN("mà", "but · falling tone (huyền)", "lan",
        "The mark slopes down: let your voice drop gently and relax.", "Dấu đi xuống: hạ giọng xuống nhẹ nhàng, thư thả."),
  HEAR(["ma", "má", "mà"], 1),
  LEARN("mả", "grave · dipping tone (hỏi)", "lan",
        RN("Like a curious 'hmm?': your voice dips down, then comes back up.",
           "In Central Vietnam, hỏi and ngã sound the same. Learn both marks anyway: spelling keeps them apart.",
           "In the South, hỏi and ngã sound the same, so 'mả' and 'mã' are said alike. Spelling still keeps both marks."),
        RN("Giống tiếng 'hửm?' tò mò: giọng đi xuống rồi vòng lên.",
           "Ở miền Trung, dấu hỏi và dấu ngã nghe giống nhau. Bạn vẫn học cả hai dấu vì chữ viết vẫn phân biệt.",
           "Ở miền Nam, dấu hỏi và dấu ngã đọc giống nhau, nên 'mả' và 'mã' nghe như nhau. Chữ viết vẫn giữ cả hai dấu.")),
  LEARN("mã", "horse (in old words) · broken tone (ngã)", "lan",
        RN("It rises with a little catch in the middle, as if your voice skips.",
           "In Central Vietnam this sounds like hỏi. Just remember which words take the ngã mark.",
           "In the South this sounds just like hỏi. Just remember which words take the ngã mark."),
        RN("Giọng đi lên và hơi ngắt ở giữa, như bị vấp nhẹ.",
           "Ở miền Trung, dấu này đọc như dấu hỏi. Bạn chỉ cần nhớ chữ nào viết dấu ngã.",
           "Ở miền Nam, dấu này đọc y như dấu hỏi. Bạn chỉ cần nhớ chữ nào viết dấu ngã.")),
  LEARN("mạ", "rice seedling · heavy tone (nặng)", "lan",
        "Short, low and cut off, like a little drop: the dot sits under the letter.", "Ngắn, thấp và dứt khoát, như một giọt rơi: dấu chấm nằm dưới chữ."),
  HEAR(["mà", "mạ", "má"], 1),
  HEAR(["mả", "ma", "mạ"], 0),
  X("meaning", 1, vi="Xin chào!", options=["Hello!", "Thank you!", "Goodbye!"], answer=0, speaker="lan"),
  X("dialogue", 2, title_en="Lan and Minh say hello", title_vi="Lan và Minh chào nhau", lines=[
    {"speaker": "lan", "vi": "Xin chào! Mình là Lan.", "en": "Hello! I'm Lan."},
    {"speaker": "minh", "vi": "Chào Lan! Mình là Minh.", "en": "Hi, Lan! I'm Minh."},
    {"speaker": "lan", "vi": "Rất vui được gặp bạn!", "en": "Nice to meet you!"},
    {"speaker": "minh", "vi": R("Mình cũng vậy!", "Mình cũng rứa!", "Mình cũng vậy!"), "en": "Me too!"}]),
  X("speak", 3, vi="Xin chào!", en="Hello!", speaker="lan"),
  X("speak", 3, vi="ma, má, mà, mả, mã, mạ.", en="The six tones, one after another.", speaker="lan"),
  X("speak", 3, vi="Rất vui được gặp bạn!", en="Nice to meet you!", speaker="lan"),
  HEAR(["mã", "ma", "mà"], 0, part=4),
  HEAR(["mạ", "má", "ma"], 2, part=4),
  HEAR(["mả", "mà", "má"], 1, part=4),
  SPELL("mom (in the South) · rising tone", "má", ["m", "a", SAC], [HUYEN]),
  SPELL("but · falling tone", "mà", ["m", "a", HUYEN], [SAC]),
  X("pick_vi", 4, en="Nice to meet you!", options=["Rất vui được gặp bạn!", "Xin chào!", "Mình là Lan."], answer=0, speaker="lan"),
  WORDS("Hello! I'm Lan.", "Xin chào! Mình là Lan.", ["bạn", "vui"]),
])
LESSONS["starter_tones"] = dict(xp=20, custom=True,
  quiz=QZ("How many tones does Vietnamese have?", "Tiếng Việt có mấy thanh điệu?",
          [("Six", "Sáu"), ("Three", "Ba"), ("None", "Không có")], 0,
          "Six tones: ngang, sắc, huyền, hỏi, ngã, nặng. Five have a mark; the level tone has none.",
          "Sáu thanh: ngang, sắc, huyền, hỏi, ngã, nặng. Năm thanh có dấu, thanh ngang thì không."),
  card=CARD("🎶", "A language that sings", "Thứ tiếng biết hát",
            "Vietnamese sounds musical because every word has a tone. The little marks above and below the letters tell you how to sing each word: 'ma' is a ghost, 'má' a mom, 'mạ' a rice seedling. Get the tone right and people understand you even with a strong accent.",
            "Tiếng Việt nghe như hát vì từ nào cũng có thanh điệu. Những dấu nhỏ trên và dưới chữ cho bạn biết hát mỗi từ thế nào: 'ma' là con ma, 'má' là mẹ, 'mạ' là cây lúa non. Đúng thanh là người ta hiểu bạn, dù giọng còn lơ lớ.",
            "Sân bay Nội Bài"))

# ---------------------------------------------------------------- A0-1.2 vowels
STARTER["starter_vowels"] = dict(xp=20, exercises=[
  LEARN("ba · ăn · ấm", "three · eat · warm", "lan",
        "a is an open 'ah' as in 'father'. ă is the same sound, only quicker. â is a short 'uh' as in 'but'.",
        "a là 'a' mở như trong 'father'. ă cũng vậy nhưng ngắn hơn. â là 'ớ' ngắn, như 'u' trong 'but'."),
  LEARN("em · đêm", "younger sibling (also 'you') · night", "lan",
        "e is open, as in 'bed'. ê is closed, like the 'e' in 'hey', without sliding into 'y'.",
        "e mở như trong 'bed'. ê khép hơn, như 'e' trong 'hey' nhưng không trượt sang 'y'."),
  HEAR(["em", "êm", "am"], 0),
  LEARN("cho · cô · ơi", "to give · miss / aunt · hey! (calling someone)", "lan",
        "o is open, like 'aw' in 'law'. ô is a round 'oh'. ơ is like the 'u' in 'fur', without the r.",
        "o mở như 'aw' trong 'law'. ô là 'ô' tròn môi. ơ giống 'u' trong 'fur' nhưng không có r."),
  HEAR(["cô", "cơ", "co"], 1),
  LEARN("thu · thư", "autumn · letter", "lan",
        "u is 'oo' with round lips. ư is the same 'oo' with smiling lips: your lips stay flat, your tongue does the work.",
        "u là 'u' tròn môi. ư cũng là 'u' nhưng môi cười, giữ môi dẹt, lưỡi làm việc."),
  HEAR(["thu", "thư", "thi"], 1),
  LEARN("đi · ly", "to go · glass", "lan",
        RN("i and y both sound like 'ee' in 'see'.", "i and y both sound like 'ee' in 'see'. In Central and Southern Vietnam a glass is 'ly'.",
           "i and y both sound like 'ee' in 'see'. In the South a glass is 'ly'."),
        RN("i và y đều đọc như 'ee' trong 'see'.", "i và y đều đọc như 'ee' trong 'see'. Ở miền Trung và miền Nam, cái cốc gọi là 'ly'.",
           "i và y đều đọc như 'ee' trong 'see'. Ở miền Nam, cái cốc gọi là 'ly'.")),
  X("meaning", 1, vi="ăn", options=["to eat", "warm", "three"], answer=0, speaker="lan"),
  X("dialogue", 2, title_en="Mai calls Lan for lunch", title_vi="Mai rủ Lan đi ăn", lines=[
    {"speaker": "mai", "vi": "Lan ơi!", "en": "Hey, Lan!"},
    {"speaker": "lan", "vi": "Ơi! Mai à?", "en": "Yes? Is that you, Mai?"},
    {"speaker": "mai", "vi": R("Đi ăn không?", "Đi ăn không?", "Đi ăn hông?"), "en": "Want to go eat?"},
    {"speaker": "lan", "vi": R("Đi! Ăn phở nhé!", "Đi! Ăn phở nghe!", "Đi! Ăn phở nha!"), "en": "Let's go! Phở, okay?"}]),
  X("speak", 3, vi="ba · ăn · ấm", en="three · eat · warm", speaker="lan"),
  X("speak", 3, vi="cho · cô · ơi", en="to give · miss · hey!", speaker="lan"),
  X("speak", 3, vi="Lan ơi!", en="Hey, Lan!", speaker="mai"),
  HEAR(["ấm", "ăn", "am"], 0, part=4),
  HEAR(["đêm", "em", "đi"], 0, part=4),
  SPELL("to eat", "ăn", ["ă", "n"], ["a", "â"]),
  SPELL("miss / aunt", "cô", ["c", "ô"], ["o", "ơ"]),
  SPELL("letter (mail)", "thư", ["th", "ư"], ["u", "i"]),
  X("pick_vi", 4, en="Want to go eat?", options=[R("Đi ăn không?", "Đi ăn không?", "Đi ăn hông?"), "Lan ơi!", "Ơi!"], answer=0, speaker="mai"),
  WORDS("Hey, Lan!", "Lan ơi!", ["cô", "ăn"], "mai"),
])
LESSONS["starter_vowels"] = dict(xp=20, custom=True,
  quiz=QZ("Vietnamese is written with…", "Tiếng Việt được viết bằng…",
          [("Latin letters with marks for tones and vowels", "Chữ cái Latinh có thêm dấu thanh và dấu nguyên âm"),
           ("Chinese characters", "Chữ Hán"), ("Its own round alphabet", "Một bảng chữ tròn riêng")], 0,
          "Chữ Quốc ngữ uses Latin letters, plus hats, hooks and tone marks, so you can sound out any word once you know them.",
          "Chữ Quốc ngữ dùng chữ cái Latinh, thêm mũ, móc và dấu thanh, nên biết rồi là đánh vần được mọi chữ."),
  card=CARD("✍️", "Chữ Quốc ngữ, the national script", "Chữ Quốc ngữ",
            "For centuries Vietnamese was written in Chinese-based characters. In the 1600s, Vietnamese and European scholars began writing it with Latin letters, and in the 20th century this script, chữ Quốc ngữ, became the way everyone writes. That's good news for you: learn the letters and their sounds, and you can read any word out loud.",
            "Suốt nhiều thế kỷ, tiếng Việt được viết bằng chữ Hán, chữ Nôm. Từ thế kỷ 17, các học giả Việt Nam và châu Âu bắt đầu ghi tiếng Việt bằng chữ cái Latinh, và tới thế kỷ 20, chữ Quốc ngữ trở thành chữ viết của mọi người. Tin vui cho bạn: thuộc mặt chữ và cách đọc là đọc to được mọi từ.",
            "Thanh Chiêm, Quảng Nam"))

# ---------------------------------------------------------------- A0-1.3 consonants
STARTER["starter_consonants"] = dict(xp=20, exercises=[
  LEARN("đi · da", "to go · skin", "lan",
        RN("đ (with a bar) is the 'd' in 'day'. Plain d sounds like 'z' in the North.",
           "đ (with a bar) is the 'd' in 'day'. Plain d sounds like 'y' in 'yes' in Central Vietnam.",
           "đ (with a bar) is the 'd' in 'day'. Plain d sounds like 'y' in 'yes' in the South."),
        RN("đ (có gạch) đọc như 'd' trong 'day'. d không gạch ở miền Bắc đọc như 'z'.",
           "đ (có gạch) đọc như 'd' trong 'day'. d không gạch ở miền Trung đọc như 'y' trong 'yes'.",
           "đ (có gạch) đọc như 'd' trong 'day'. d không gạch ở miền Nam đọc như 'y' trong 'yes'.")),
  LEARN("ngon · nghe", "delicious · to listen", "lan",
        "ng (and ngh before e, ê, i) is the 'ng' in 'sing', but at the start of the word. Hum it first, then open your mouth.",
        "ng (viết ngh trước e, ê, i) là âm 'ng' như cuối chữ 'sing', nhưng đặt ở đầu. Ngân trong mũi trước, rồi mở miệng."),
  LEARN("nhà", "house, home", "lan", "nh is like the 'ny' in 'canyon'.", "nh giống 'ny' trong 'canyon'."),
  HEAR(["ngon", "non", "con"], 0),
  LEARN("cha · tra", "father · to look up", "lan",
        RN("In the North, ch and tr sound almost the same, like 'ch' in 'chop'.",
           "ch is like 'ch' in 'chop'. tr curls the tongue back a little: you'll hear the difference here.",
           "ch is like 'ch' in 'chop'. tr curls the tongue back a little: you'll hear the difference here."),
        RN("Ở miền Bắc, ch và tr đọc gần như nhau, như 'ch' trong 'chop'.",
           "ch đọc như 'ch' trong 'chop'. tr cong lưỡi lên một chút, nghe sẽ khác.",
           "ch đọc như 'ch' trong 'chop'. tr cong lưỡi lên một chút, nghe sẽ khác.")),
  LEARN("khó · phở · thơ", "hard · phở · poem", "lan",
        "kh is a soft rasp, like 'ch' in German 'Bach'. ph is simply 'f'. th is 't' with a little puff of air.",
        "kh là âm khàn nhẹ, như 'ch' trong chữ Đức 'Bach'. ph là 'f'. th là 't' bật hơi."),
  HEAR(["khó", "có", "gió"], 0),
  LEARN("xe · sữa", "motorbike, vehicle · milk", "lan",
        RN("In the North, x and s both sound like 's'.", "x is 's'. s is closer to 'sh' in Central Vietnam.", "x is 's'. s is closer to 'sh' in the South."),
        RN("Ở miền Bắc, x và s đều đọc như 's'.", "x đọc 's'. s ở miền Trung gần với 'sh'.", "x đọc 's'. s ở miền Nam gần với 'sh'.")),
  X("meaning", 1, vi="ngon", options=["delicious", "house", "hard"], answer=0, speaker="lan"),
  X("dialogue", 2, title_en="Minh and Lan eat phở", title_vi="Minh và Lan ăn phở", lines=[
    {"speaker": "minh", "vi": "Phở ngon không?", "en": "Is the phở good?"},
    {"speaker": "lan", "vi": "Ngon lắm!", "en": "Really good!"},
    {"speaker": "minh", "vi": R("Cho mình một bát nhé!", "Cho mình một tô nghe!", "Cho mình một tô nha!"), "en": "I'll have a bowl, too!"},
    {"speaker": "lan", "vi": "Đây! Ăn đi!", "en": "Here you go! Eat up!"}]),
  X("speak", 3, vi="Ngon lắm!", en="Really good!", speaker="lan"),
  X("speak", 3, vi="Phở ngon không?", en="Is the phở good?", speaker="minh"),
  X("speak", 3, vi="khó · phở · thơ", en="hard · phở · poem", speaker="lan"),
  HEAR(["nhà", "na", "ngà"], 0, part=4),
  HEAR(["thơ", "tơ", "phở"], 0, part=4),
  SPELL("house, home", "nhà", ["nh", "a", HUYEN], ["ng", SAC]),
  SPELL("phở", "phở", ["ph", "ơ", HOI], ["th", NGA]),
  SPELL("hard, difficult", "khó", ["kh", "o", SAC], ["c", "ô"]),
  X("pick_vi", 4, en="Really good!", options=["Ngon lắm!", "Khó lắm!", "Đây!"], answer=0, speaker="lan"),
  WORDS("Is the phở good?", "Phở ngon không?", ["nhà", "đi"], "minh"),
])
LESSONS["starter_consonants"] = dict(xp=20, custom=True,
  quiz=QZ("Which letter sounds like the 'd' in 'day'?", "Chữ nào đọc như 'd' trong 'day'?",
          [("đ", "đ"), ("d", "d"), ("gi", "gi")], 0,
          "đ, with the little bar, is the 'd' you know. Plain d sounds like 'z' or 'y', depending on the region.",
          "đ có gạch mới là 'd' quen thuộc. d không gạch đọc như 'z' hoặc 'y', tuỳ miền."),
  card=CARD("🗺️", "One letter, many sounds", "Một chữ, nhiều cách đọc",
            "Vietnamese is spelled the same everywhere, but each region says some letters its own way: d, gi and r, s and x, tr and ch, and some tones. None of them is 'wrong'. That's why Bánh Mì Yap teaches you the accent you chose, and you'll still read the same words as everyone else.",
            "Tiếng Việt viết giống nhau ở mọi nơi, nhưng mỗi miền đọc vài chữ theo cách riêng: d, gi và r, s và x, tr và ch, cả vài thanh điệu. Không cách nào là 'sai' cả. Vì vậy Bánh Mì Yap dạy bạn đúng giọng bạn chọn, và bạn vẫn đọc cùng những chữ như mọi người.",
            "Bến Ninh Kiều, Cần Thơ"))

# ---------------------------------------------------------------- A0-2.1 build a word
STARTER["starter_build"] = dict(xp=20, exercises=[
  LEARN("bà", "grandma", "lan",
        "Every Vietnamese word is one syllable: a start (b) + a vowel (a) + a tone (the falling mark) = bà.",
        "Mỗi tiếng trong tiếng Việt là một âm tiết: phụ âm đầu (b) + nguyên âm (a) + dấu (huyền) = bà."),
  LEARN("cá", "fish", "lan", "c + a + the rising mark = cá. Change only the tone and you get a new word: ca is a mug, cà is eggplant.",
        "c + a + dấu sắc = cá. Chỉ đổi dấu là thành từ mới: ca là cái ca, cà là quả cà."),
  HEAR(["cá", "cà", "ca"], 0),
  LEARN("cam", "orange (the fruit)", "lan", "Some words end with a consonant: m, n, ng, nh, c, ch, p or t.",
        "Có từ kết thúc bằng phụ âm: m, n, ng, nh, c, ch, p hoặc t."),
  LEARN("bánh", "cake, bread", "lan", "b + a + nh + the rising mark = bánh. The tone mark sits on the vowel.",
        "b + a + nh + dấu sắc = bánh. Dấu thanh luôn đặt trên nguyên âm."),
  LEARN("mì", "wheat, noodles", "lan", "m + i + the falling mark = mì.", "m + i + dấu huyền = mì."),
  LEARN("bánh mì", "bánh mì!", "lan", "Two words, written apart: bánh (bread) + mì (wheat). You can read your first Vietnamese food! 🥖",
        "Hai tiếng, viết tách nhau: bánh + mì. Bạn đã đọc được món ăn Việt đầu tiên! 🥖"),
  HEAR(["bánh", "bán", "bàn"], 0),
  X("meaning", 1, vi="cá", options=["fish", "grandma", "orange"], answer=0, speaker="lan"),
  X("dialogue", 2, title_en="Lan buys a bánh mì", title_vi="Lan mua bánh mì", lines=[
    {"speaker": "lan", "vi": R("Cho mình một cái bánh mì!", "Cho mình một ổ bánh mì!", "Cho mình một ổ bánh mì!"), "en": "One bánh mì, please!"},
    {"speaker": "nam", "vi": R("Dạ, ba mươi nghìn ạ.", "Dạ, ba mươi ngàn.", "Dạ, ba chục ngàn nha."), "en": "Sure, that's thirty thousand đồng."},
    {"speaker": "lan", "vi": CAMON0, "en": "Thank you!"}]),
  X("speak", 3, vi="bánh mì", en="bánh mì", speaker="lan"),
  X("speak", 3, vi=R("Cho mình một cái bánh mì!", "Cho mình một ổ bánh mì!", "Cho mình một ổ bánh mì!"), en="One bánh mì, please!", speaker="lan"),
  X("speak", 3, vi="bà · cá · cam", en="grandma · fish · orange", speaker="lan"),
  SPELL("grandma", "bà", ["b", "a", HUYEN], [SAC]),
  SPELL("fish", "cá", ["c", "a", SAC], [HUYEN, NANG]),
  SPELL("orange (the fruit)", "cam", ["c", "a", "m"], ["n", "ng"]),
  SPELL("cake, bread", "bánh", ["b", "a", "nh", SAC], ["ng", HUYEN]),
  SPELL("wheat, noodles", "mì", ["m", "i", HUYEN], [HOI]),
  HEAR(["mì", "mí", "mi"], 0, part=4),
  X("pick_vi", 4, en="One bánh mì, please!", options=[R("Cho mình một cái bánh mì!", "Cho mình một ổ bánh mì!", "Cho mình một ổ bánh mì!"), "bánh mì", "Cảm ơn!"], answer=0, speaker="lan"),
])
LESSONS["starter_build"] = dict(xp=20, custom=True,
  quiz=QZ("How do you write the Vietnamese word for this sandwich?", "Chữ 'bánh mì' được viết thế nào?",
          [("bánh mì: two words, written apart", "bánh mì: hai tiếng, viết tách nhau"), ("banhmi: one word", "banhmi: viết liền"), ("bánh-mì: with a dash", "bánh-mì: có gạch nối")], 0,
          "Vietnamese writes every syllable apart, so bánh mì is two words with a space between them.",
          "Tiếng Việt viết tách từng tiếng, nên bánh mì là hai tiếng có khoảng cách ở giữa."),
  card=CARD("🥖", "Every syllable counts", "Mỗi tiếng đều có nghĩa",
            "In Vietnamese, every syllable is written on its own and most of them mean something by themselves. Put two together and you get new words: bánh (cake, bread) + mì (wheat) = bánh mì. Once you can build one syllable, you can read a whole menu!",
            "Trong tiếng Việt, mỗi tiếng được viết riêng và phần lớn đều tự mang nghĩa. Ghép hai tiếng lại là có từ mới: bánh + mì = bánh mì. Ghép được một tiếng là bạn đọc được cả thực đơn!",
            "Tiệm bánh mì Hội An"))

# ---------------------------------------------------------------- A0-2.2 numbers & tiny words
STARTER["starter_numbers"] = dict(xp=20, exercises=[
  LEARN("một · hai · ba", "one · two · three", "lan"),
  LEARN(R("bốn · năm · sáu", "bốn · năm · sáu", "bốn · năm · sáu"), "four · five · six", "lan"),
  LEARN("bảy · tám · chín · mười", "seven · eight · nine · ten", "lan"),
  HEAR(["bốn", "bảy", "ba"], 1),
  HEAR(["chín", "tám", "mười"], 0),
  LEARN("Có.", "Yes. (or: I have.)", "lan", "'Có' answers 'yes' to a 'có… không?' question.", "'Có' là câu trả lời 'có' cho câu hỏi 'có… không?'."),
  LEARN("Không.", "No.", "lan"),
  LEARN(R("Vâng.", "Dạ.", "Dạ."), "Yes. (polite)", "lan",
        RN("'Vâng' is the polite 'yes' in the North. You'll also hear 'dạ', which works everywhere.", "'Dạ' is the polite 'yes' here, and it works everywhere.", "'Dạ' is the polite 'yes' here, and it works everywhere."),
        RN("'Vâng' là tiếng 'có' lễ phép ở miền Bắc. Bạn cũng sẽ nghe 'dạ', nói ở đâu cũng được.", "'Dạ' là tiếng 'có' lễ phép ở đây, nói ở đâu cũng được.", "'Dạ' là tiếng 'có' lễ phép ở đây, nói ở đâu cũng được.")),
  LEARN(CAMON0, "Thank you!", "lan"),
  LEARN("Xin lỗi!", "Sorry! / Excuse me!", "lan"),
  X("meaning", 1, vi="Xin lỗi!", options=["Sorry!", "Thank you!", "Hello!"], answer=0, speaker="lan"),
  X("meaning", 1, vi="Không.", options=["No.", "Yes.", "Ten."], answer=0, speaker="lan"),
  X("dialogue", 2, title_en="Lan buys oranges", title_vi="Lan mua cam", lines=[
    {"speaker": "nam", "vi": R("Chị mua mấy quả?", "Chị mua mấy trái?", "Chị mua mấy trái?"), "en": "How many would you like?"},
    {"speaker": "lan", "vi": R("Hai quả.", "Hai trái.", "Hai trái."), "en": "Two."},
    {"speaker": "nam", "vi": R("Hai mươi nghìn ạ.", "Hai mươi ngàn.", "Hai chục ngàn nha."), "en": "Twenty thousand đồng."},
    {"speaker": "lan", "vi": R("Vâng, cảm ơn anh!", "Dạ, cảm ơn anh!", "Dạ, cám ơn anh!"), "en": "Okay, thank you!"}]),
  X("speak", 3, vi="một · hai · ba", en="one · two · three", speaker="lan"),
  X("speak", 3, vi=CAMON0, en="Thank you!", speaker="lan"),
  X("speak", 3, vi="Xin lỗi!", en="Sorry!", speaker="lan"),
  HEAR(["sáu", "sao", "sau"], 0, part=4),
  HEAR(["mười", "mùi", "một"], 0, part=4),
  HEAR(["năm", "nằm", "nam"], 0, part=4),
  X("pick_vi", 4, en="Sorry! / Excuse me!", options=["Xin lỗi!", CAMON0, "Không."], answer=0, speaker="lan"),
  WORDS("Thank you!", CAMON0, ["xin", "lỗi"]),
  WORDS("Sorry!", "Xin lỗi!", ["cảm", "không"]),
])
LESSONS["starter_numbers"] = dict(xp=20, custom=True,
  quiz=QZ("Which number do many Vietnamese people love to have in a phone number?", "Nhiều người Việt thích có số nào trong số điện thoại?",
          [("9", "9"), ("4", "4"), ("0", "0")], 0,
          "Nine (chín) sounds like 'lasting a long time' in Sino-Vietnamese, so it brings good luck.",
          "Số chín đọc theo âm Hán Việt là 'cửu', giống 'lâu dài', nên được xem là may mắn."),
  card=CARD("🍀", "Lucky number nine", "Con số may mắn",
            "Many Vietnamese people love the number 9: in Sino-Vietnamese it sounds like 'long-lasting'. Phone numbers and license plates full of nines can be very popular. When you count, you're also learning a little bit of luck!",
            "Nhiều người Việt rất thích số 9, vì âm Hán Việt 'cửu' gần với 'trường cửu', nghĩa là lâu dài. Số điện thoại, biển số xe nhiều số chín rất được ưa chuộng. Học đếm là học luôn chút may mắn!",
            "Chợ hoa Tết"))

# ---------------------------------------------------------------- A0-2.3 who's who
STARTER["starter_people"] = dict(xp=20, exercises=[
  LEARN("anh", "older brother · a man a bit older than you", "lan",
        "Vietnamese has no single word for 'you'. You call people like family, by how old they are compared to you.",
        "Tiếng Việt không có một chữ 'you' cho tất cả. Mình gọi người khác như người trong nhà, theo tuổi so với mình."),
  LEARN("chị", "older sister · a woman a bit older than you", "lan"),
  LEARN("em", "younger sibling · someone younger than you", "lan", "Then 'em' is also how a younger person says 'I'.", "Và 'em' cũng là cách người nhỏ tuổi hơn xưng mình."),
  LEARN("bạn", "friend · 'you' for someone your age", "lan"),
  HEAR(["anh", "em", "ông"], 1),
  LEARN(R("cô · chú", "o · chú", "cô · chú"), "aunt · uncle: people your parents' age", "lan",
        RN("", "In Huế, 'o' is a friendly word for an aunt or a woman your parents' age.", ""),
        RN("", "Ở Huế, 'o' là cách gọi thân thương cô, hay người phụ nữ bằng tuổi ba mạ mình.", "")),
  LEARN("ông · bà", "grandpa · grandma: older people", "lan"),
  HEAR(["chị", "chú", "cô"], 0),
  LEARN("Chào chị!", "Hello! (to a woman a bit older than you)", "lan", "Add the person's word after 'Chào': Chào anh, Chào em, Chào bà.",
        "Thêm cách gọi người đó sau chữ 'Chào': Chào anh, Chào em, Chào bà."),
  LEARN(R("Em cảm ơn chị!", "Em cảm ơn chị!", "Em cám ơn chị!"), "Thank you! (a younger person to an older woman)", "lan"),
  X("meaning", 1, vi="bạn", options=["friend · 'you' for someone your age", "grandma", "uncle"], answer=0, speaker="lan"),
  X("dialogue", 2, title_en="Minh greets Lan's grandma", title_vi="Minh chào bà của Lan", lines=[
    {"speaker": "minh", "vi": "Cháu chào bà ạ!", "en": "Hello, Grandma! (polite)"},
    {"speaker": "ba-hoa", "vi": "Chào cháu!", "en": "Hello, dear!"},
    {"speaker": "minh", "vi": "Bà khỏe không ạ?", "en": "How are you, Grandma?"},
    {"speaker": "ba-hoa", "vi": R("Bà khỏe. Cảm ơn cháu!", "Bà khỏe. Cảm ơn cháu!", "Bà khỏe. Cám ơn cháu!"), "en": "I'm well. Thank you, dear!"}]),
  X("speak", 3, vi="Cháu chào bà ạ!", en="Hello, Grandma! (polite)", speaker="minh"),
  X("speak", 3, vi=R("Em cảm ơn chị!", "Em cảm ơn chị!", "Em cám ơn chị!"), en="Thank you! (to an older woman)", speaker="lan"),
  X("speak", 3, vi="anh · chị · em", en="older brother · older sister · younger sibling", speaker="lan"),
  HEAR(["bà", "ba", "bạn"], 2, part=4),
  X("pick_vi", 4, en="Hello! (to a man a bit older than you)", options=["Chào anh!", "Chào em!", "Chào bà!"], answer=0, speaker="lan"),
  X("pick_vi", 4, en="How are you, Grandma?", options=["Bà khỏe không ạ?", "Chào cháu!", "Cháu chào bà ạ!"], answer=0, speaker="minh"),
  WORDS("Hello! (to a man a bit older than you)", "Chào anh!", ["chị", "em"]),
  WORDS("Thank you! (a younger person to an older woman)", R("Em cảm ơn chị!", "Em cảm ơn chị!", "Em cám ơn chị!"), ["anh", "bà"]),
])
LESSONS["starter_people"] = dict(xp=20, custom=True,
  quiz=QZ("You meet a woman a few years older than you. You say…", "Bạn gặp một chị lớn hơn mình vài tuổi. Bạn nói…",
          [("Chào chị!", "Chào chị!"), ("Chào em!", "Chào em!"), ("Chào ông!", "Chào ông!")], 0,
          "'Chị' is for a woman a bit older than you. 'Em' would make her younger, and 'ông' is for an old man.",
          "'Chị' dành cho người phụ nữ lớn hơn mình một chút. 'Em' là người nhỏ hơn, còn 'ông' là cụ ông."),
  card=CARD("👨‍👩‍👧", "Everyone is family", "Ai cũng là người nhà",
            "In Vietnam, even strangers are called like family: the young waiter is 'em', the lady at the market is 'cô' or 'chị', the old man next door is 'ông'. It sounds warm, and it shows respect. Getting it right is one of the sweetest compliments you can give.",
            "Ở Việt Nam, người lạ cũng được gọi như người nhà: bạn phục vụ trẻ là 'em', cô bán hàng ngoài chợ là 'cô' hay 'chị', ông cụ hàng xóm là 'ông'. Nghe ấm áp mà lại lễ phép. Gọi đúng là một lời khen dễ thương nhất bạn có thể dành cho người ta.",
            "Bữa cơm gia đình"))
