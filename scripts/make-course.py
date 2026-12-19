"""Builds content/course.json — the starter course — from the lesson specs below plus
content/source/meta.json (topics, characters, badges) and content/source/culture.json
(culture quiz, culture card and role-play per lesson).

Every lesson follows the same 20–30 minute plan:
  1 Words & phrases  · 2 Model dialogue  · 3 Speaking  · 4 Practice  · 5 Role-play & culture
(part 6, "fix your mistakes", is added by the app at the end of each lesson).

Run:  python3 scripts/make-course.py && node scripts/make-seed.mjs
"""
import json, os, random, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from dialects import to_region  # noqa: E402

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
meta = json.load(open(os.path.join(ROOT, "content/source/meta.json"), encoding="utf-8"))
culture = json.load(open(os.path.join(ROOT, "content/source/culture.json"), encoding="utf-8"))


def R(n, c=None, s=None):
    """Vietnamese text by region: North, Central, South (Central/South default to North)."""
    c = c or n
    s = s or n
    return n if n == c == s else {"north": n, "central": c, "south": s}


def RN(n, c, s):
    """A phrase note for each region. An empty text means no note for that region (it does not fall back to the North)."""
    if n == c == s:
        return n
    return {"north": n, "central": c, "south": s}


def north(v):
    return v if isinstance(v, str) else v["north"]


def P(vi, en, sp="lan", note_en="", note_vi="", lit=""):
    """A phrase. For idioms and sayings, en is what it really means and lit is the word-for-word reading."""
    return {"vi": vi, "en": en, "speaker": sp, "note_en": note_en, "note_vi": note_vi, "lit": lit}


def Q(q_en, q_vi, options, answer=0):
    return {"q_en": q_en, "q_vi": q_vi, "options": [{"en": a, "vi": b} for a, b in options], "answer": answer}


def opt(vi, en, face, why_en, why_vi):
    return {"vi": vi, "en": en, "face": face, "why_en": why_en, "why_vi": why_vi}


def RP(scenario_en, scenario_vi, npc_speaker, npc_vi, options, me="lan"):
    return {"scenario_en": scenario_en, "scenario_vi": scenario_vi, "me": me,
            "turns": [{"npc": {"speaker": npc_speaker, "vi": npc_vi}, "options": options}]}


CAMON = R("Cảm ơn", "Cảm ơn", "Cám ơn")
RE_TRAI = R("Đi thẳng rồi rẽ trái.", "Đi thẳng rồi quẹo trái.", "Đi thẳng rồi quẹo trái.")

LESSONS = {}

# ============================================================== A1
LESSONS["greetings"] = dict(xp=30,
  phrases=[
    P("Xin chào.", "Hello.", "lan", "You'll often hear 'Chào anh' or 'Chào chị': hello plus the person's pronoun.", "Người Việt hay nói 'Chào anh', 'Chào chị': lời chào đi kèm cách xưng hô."),
    P("Chào anh.", "Hello (to a man a bit older than you).", "lan"),
    P(R("Cảm ơn.", "Cảm ơn.", "Cám ơn."), "Thank you.", "lan", RN("", "", "In the South, people usually say (and write) 'Cám ơn'."), RN("", "", "Ở miền Nam, mọi người thường nói và viết 'Cám ơn'.")),
    P(R("Không có gì.", "Không có chi.", "Không có gì."), "You're welcome.", "minh", RN("", "In Central Vietnam, 'chi' means 'what' (gì).", ""), RN("", "Ở miền Trung, 'chi' nghĩa là 'gì'.", "")),
    P("Xin lỗi.", "Sorry. / Excuse me.", "lan"),
    P("Tạm biệt.", "Goodbye.", "minh"),
    P("Hẹn gặp lại.", "See you later.", "lan"),
    P(R("Vâng.", "Dạ.", "Dạ."), "Yes (polite).", "lan", RN("'Vâng' is the classic polite 'yes' in the North. You'll also hear 'dạ', which works everywhere.", "'Dạ' is the polite 'yes' here, and it's understood everywhere.", "'Dạ' is the polite 'yes' here, and it's understood everywhere."), RN("'Vâng' là tiếng 'có' lễ phép ở miền Bắc. Bạn cũng sẽ nghe 'dạ', nói ở đâu cũng được.", "'Dạ' là tiếng 'có' lễ phép ở đây, và ở đâu người ta cũng hiểu.", "'Dạ' là tiếng 'có' lễ phép ở đây, và ở đâu người ta cũng hiểu.")),
    P("Bạn khỏe không?", "How are you?", "minh"),
    P(R("Tôi khỏe, cảm ơn.", "Tôi khỏe, cảm ơn.", "Tôi khỏe, cám ơn."), "I'm fine, thank you.", "lan"),
  ],
  dialogue=("Minh and Lan meet in the morning", "Minh và Lan gặp nhau buổi sáng", [
    ("minh", "Chào Lan!", "Hi, Lan!"),
    ("lan", "Chào anh Minh! Anh khỏe không?", "Hi, Minh! How are you?"),
    ("minh", R("Anh khỏe, cảm ơn em. Còn em?", "Anh khỏe, cảm ơn em. Còn em?", "Anh khỏe, cám ơn em. Còn em?"), "I'm fine, thanks. And you?"),
    ("lan", "Em cũng khỏe ạ.", "I'm fine too."),
    ("minh", "Xin lỗi, anh phải đi rồi.", "Sorry, I have to go now."),
    ("lan", R("Vâng, hẹn gặp lại anh!", "Dạ, hẹn gặp lại anh!", "Dạ, hẹn gặp lại anh!"), "Okay, see you later!"),
    ("minh", "Tạm biệt em!", "Bye!"),
  ]),
  comp=[
    Q("How is Minh?", "Minh có khỏe không?", [("He's fine.", "Anh ấy khỏe."), ("He's tired.", "Anh ấy mệt."), ("He's sick.", "Anh ấy bị ốm.")]),
    Q("Why does Minh leave?", "Vì sao Minh đi?", [("He has to go.", "Anh ấy phải đi."), ("He's angry.", "Anh ấy giận."), ("He's hungry.", "Anh ấy đói.")]),
    Q("Lan calls Minh 'anh' because…", "Lan gọi Minh là 'anh' vì…", [("he is a bit older than her", "anh ấy lớn tuổi hơn cô một chút"), ("he is her teacher", "anh ấy là thầy giáo của cô"), ("he is younger than her", "anh ấy nhỏ tuổi hơn cô")]),
  ],
  speak=[0, 2, 8, 9, 6],
  builds=[("Thank you, goodbye!", R("Cảm ơn, tạm biệt!", "Cảm ơn, tạm biệt!", "Cám ơn, tạm biệt!"), ["xin", "lỗi"], "lan"),
          ("How are you?", "Bạn khỏe không?", ["gì", "tên"], "minh"),
          ("I'm fine, thank you.", R("Tôi khỏe, cảm ơn.", "Tôi khỏe, cảm ơn.", "Tôi khỏe, cám ơn."), ["không", "bạn"], "lan"),
          ("See you later!", "Hẹn gặp lại!", ["tạm", "chào"], "lan")])

LESSONS["pronouns"] = dict(xp=30,
  phrases=[
    P("anh", "older brother; a man a bit older than you", "minh"),
    P("chị", "older sister; a woman a bit older than you", "lan"),
    P("em", "younger sibling; anyone younger than you", "lan", "'Em' can mean 'I' or 'you', depending on who is younger.", "'Em' có thể là 'tôi' hoặc 'bạn', tuỳ ai nhỏ tuổi hơn."),
    P("cô", "a woman about your parents' age; a female teacher", "lan"),
    P("chú", "a man a little younger than your father", "minh"),
    P("bác", "a man or woman older than your parents", "minh"),
    P("ông", "grandfather; an elderly man", "ong-hung"),
    P("bà", "grandmother; an elderly woman", "ba-hoa"),
    P("Em chào anh!", "(I'm younger) Hello!", "nam"),
    P("Cháu chào bà ạ.", "(to a grandmother) Hello, grandma.", "mai", "'Ạ' at the end makes it extra polite.", "Thêm 'ạ' ở cuối câu cho thêm lễ phép."),
  ],
  dialogue=("Mai introduces her friend Nam to her grandmother", "Mai giới thiệu bạn Nam với bà", [
    ("mai", "Bà ơi, đây là Nam, bạn của cháu.", "Grandma, this is Nam, my friend."),
    ("nam", "Cháu chào bà ạ!", "Hello, grandma!"),
    ("ba-hoa", "Chào cháu. Cháu bao nhiêu tuổi?", "Hello. How old are you?"),
    ("nam", "Dạ, cháu hai mươi tuổi ạ.", "I'm twenty."),
    ("ba-hoa", R("Vậy cháu nhỏ hơn Mai một tuổi. Gọi Mai là chị nhé.", "Rứa cháu nhỏ hơn Mai một tuổi. Gọi Mai là chị nghe.", "Vậy cháu nhỏ hơn Mai một tuổi. Gọi Mai là chị nha."), "So you're a year younger than Mai. Call her 'chị'."),
    ("nam", "Dạ. Em chào chị Mai!", "Okay. Hello, (big sister) Mai!"),
    ("mai", "Chào em!", "Hi!"),
  ]),
  comp=[
    Q("How old is Nam?", "Nam bao nhiêu tuổi?", [("20", "20"), ("21", "21"), ("12", "12")]),
    Q("What should Nam call Mai?", "Nam nên gọi Mai là gì?", [("chị", "chị"), ("em", "em"), ("bà", "bà")]),
    Q("Why?", "Vì sao?", [("Mai is a little older than Nam.", "Mai lớn tuổi hơn Nam một chút."), ("Mai is his teacher.", "Mai là cô giáo của Nam."), ("Mai is his grandmother.", "Mai là bà của Nam.")]),
  ],
  speak=[8, 9, 2, 0],
  builds=[("(I'm younger) Hello, older brother!", "Em chào anh!", ["chị", "tạm"], "nam"),
          ("Hello, grandma! (polite)", "Cháu chào bà ạ!", ["ông", "em"], "mai"),
          ("This is my friend.", "Đây là bạn của tôi.", ["bà", "anh"], "lan"),
          ("I'm twenty years old.", "Tôi hai mươi tuổi.", ["mười", "bao"], "minh")])

LESSONS["names"] = dict(xp=30,
  phrases=[
    P(R("Bạn tên gì?", "Bạn tên chi?", "Bạn tên gì?"), "What's your name?", "lan", RN("", "In Central Vietnam, 'chi' means 'what' (gì).", ""), RN("", "Ở miền Trung, 'chi' nghĩa là 'gì'.", "")),
    P("Tôi tên là Lan.", "My name is Lan.", "lan"),
    P("Còn bạn?", "And you?", "minh"),
    P("Rất vui được gặp bạn.", "Nice to meet you.", "lan"),
    P(R("Tôi cũng vậy.", "Tôi cũng rứa.", "Tôi cũng vậy."), "Me too.", "minh", RN("", "'Rứa' is the Central word for 'so, like that' (vậy, thế).", ""), RN("", "'Rứa' là từ miền Trung, nghĩa là 'vậy, thế'.", "")),
    P(R("Họ của bạn là gì?", "Họ của bạn là chi?", "Họ của bạn là gì?"), "What's your last name?", "lan"),
    P("Họ của tôi là Nguyễn.", "My last name is Nguyễn.", "minh"),
    P(R("Bạn làm nghề gì?", "Bạn làm nghề chi?", "Bạn làm nghề gì?"), "What do you do (for work)?", "lan"),
    P("Tôi là giáo viên.", "I'm a teacher.", "lan"),
    P("Tôi là sinh viên.", "I'm a (college) student.", "nam"),
  ],
  dialogue=("Mai and Nam meet at a language club", "Mai và Nam gặp nhau ở câu lạc bộ ngoại ngữ", [
    ("nam", R("Chào bạn! Bạn tên gì?", "Chào bạn! Bạn tên chi?", "Chào bạn! Bạn tên gì?"), "Hi! What's your name?"),
    ("mai", "Mình tên là Mai. Còn bạn?", "I'm Mai. And you?"),
    ("nam", "Mình tên là Nam. Rất vui được gặp bạn.", "I'm Nam. Nice to meet you."),
    ("mai", R("Mình cũng vậy. Bạn làm nghề gì?", "Mình cũng rứa. Bạn làm nghề chi?", "Mình cũng vậy. Bạn làm nghề gì?"), "Me too. What do you do?"),
    ("nam", "Mình là sinh viên. Còn Mai?", "I'm a student. And you, Mai?"),
    ("mai", "Mình là giáo viên tiếng Anh.", "I'm an English teacher."),
  ]),
  comp=[
    Q("What does Nam do?", "Nam làm nghề gì?", [("He's a student.", "Anh ấy là sinh viên."), ("He's a teacher.", "Anh ấy là giáo viên."), ("He's a doctor.", "Anh ấy là bác sĩ.")]),
    Q("What does Mai teach?", "Mai dạy môn gì?", [("English", "Tiếng Anh"), ("Vietnamese", "Tiếng Việt"), ("Music", "Âm nhạc")]),
    Q("Here, 'mình' means…", "Ở đây, 'mình' có nghĩa là…", [("I (friendly)", "tôi (thân mật)"), ("my family", "gia đình tôi"), ("everyone", "mọi người")]),
  ],
  speak=[0, 1, 3, 8],
  builds=[("My name is Lan.", "Tôi tên là Lan.", ["bạn", "gì"], "lan"),
          ("Nice to meet you.", "Rất vui được gặp bạn.", ["tên", "họ"], "lan"),
          ("What do you do?", R("Bạn làm nghề gì?", "Bạn làm nghề chi?", "Bạn làm nghề gì?"), ["tên", "là"], "lan"),
          ("I'm a teacher.", "Tôi là giáo viên.", ["sinh", "nghề"], "lan")],
  roleplay=RP("At a party, someone you don't know introduces himself.", "Ở một buổi tiệc, một người lạ giới thiệu bản thân với bạn.", "nam", "Chào bạn, mình là Nam.", [
    opt("Chào Nam! Mình là Lan. Rất vui được gặp bạn!", "Hi Nam! I'm Lan. Nice to meet you!", 2, "Name, greeting and a warm 'nice to meet you' — perfect.", "Chào, xưng tên và 'rất vui được gặp' — rất chuẩn."),
    opt("Lương của bạn bao nhiêu?", "How much do you earn?", -2, "Age is a normal question in Vietnam (it sets pronouns), but salary is too personal on first meeting.", "Hỏi tuổi là bình thường (để xưng hô), nhưng hỏi lương khi mới gặp là quá riêng tư."),
    opt("Ừ.", "Yeah.", 0, "Not rude, but cold — introduce yourself back.", "Không bất lịch sự nhưng hơi lạnh lùng — hãy giới thiệu lại bản thân.")]))

LESSONS["regions"] = dict(xp=30,
  phrases=[
    P(R("Đi đâu đấy?", "Đi mô rứa?", "Đi đâu đó?"), "Where are you off to? (a friendly hello)", "mai", RN("It's really a friendly hello: a simple 'Đi chợ' (going to the market) is plenty as an answer.", "Central Vietnam has its own words: 'mô' = where, 'rứa' = so/like that, 'răng' = why. It's really a friendly hello, so a simple 'Đi chợ' is plenty as an answer.", "It's really a friendly hello: a simple 'Đi chợ' (going to the market) is plenty as an answer."), RN("Thật ra đây là lời chào thân mật: chỉ cần đáp 'Đi chợ' là đủ rồi.", "Miền Trung có từ riêng: 'mô' là đâu, 'rứa' là thế, 'răng' là sao. Đây là lời chào thân mật, chỉ cần đáp 'Đi chợ' là đủ rồi.", "Thật ra đây là lời chào thân mật: chỉ cần đáp 'Đi chợ' là đủ rồi.")),
    P("Tôi đi chợ.", "I'm going to the market.", "lan"),
    P("Tôi đi làm.", "I'm going to work.", "minh"),
    P("Tôi đi chơi.", "I'm going out (for fun).", "nam"),
    P(R("Bạn là người nước nào?", "Bạn là người nước mô?", "Bạn là người nước nào?"), "Which country are you from?", "lan"),
    P("Tôi là người Úc.", "I'm Australian.", "nam"),
    P("Tôi là người Mỹ.", "I'm American.", "mai"),
    P(R("Bạn sống ở đâu?", "Bạn sống ở mô?", "Bạn sống ở đâu?"), "Where do you live?", "lan"),
    P("Tôi sống ở Hà Nội.", "I live in Hà Nội.", "minh"),
    P("Quê tôi ở Huế.", "My hometown is Huế.", "lan"),
  ],
  dialogue=("Grandma Hoa meets Nam in the street", "Bà Hoa gặp Nam ngoài đường", [
    ("ba-hoa", R("Nam ơi, đi đâu đấy?", "Nam ơi, đi mô rứa?", "Nam ơi, đi đâu đó?"), "Nam, where are you off to?"),
    ("nam", R("Dạ, cháu đi chợ ạ. Bà đi đâu ạ?", "Dạ, cháu đi chợ ạ. Bà đi mô ạ?", "Dạ, cháu đi chợ ạ. Bà đi đâu ạ?"), "I'm going to the market. Where are you going?"),
    ("ba-hoa", "Bà đi chùa.", "I'm going to the pagoda."),
    ("ba-hoa", R("À, bạn của cháu là người nước nào?", "À, bạn của cháu là người nước mô?", "À, bạn của cháu là người nước nào?"), "Oh, which country is your friend from?"),
    ("nam", "Dạ, bạn ấy là người Úc, sống ở Sài Gòn ạ.", "She's Australian and lives in Sài Gòn."),
    ("ba-hoa", "Ồ, giỏi quá!", "Oh, how nice!"),
  ]),
  comp=[
    Q("Where is Nam going?", "Nam đi đâu?", [("To the market", "Đi chợ"), ("To work", "Đi làm"), ("To the pagoda", "Đi chùa")]),
    Q("Where is grandma going?", "Bà đi đâu?", [("To the pagoda", "Đi chùa"), ("To the market", "Đi chợ"), ("Home", "Về nhà")]),
    Q("Where is Nam's friend from?", "Bạn của Nam là người nước nào?", [("Australia", "Úc"), ("America", "Mỹ"), ("Vietnam", "Việt Nam")]),
  ],
  speak=[0, 1, 5, 8],
  builds=[("I'm Australian.", "Tôi là người Úc.", ["nào", "nước"], "nam"),
          ("I'm going to the market.", "Tôi đi chợ.", ["làm", "đâu"], "lan"),
          ("I live in Hà Nội.", "Tôi sống ở Hà Nội.", ["quê", "đi"], "minh"),
          ("My hometown is Huế.", "Quê tôi ở Huế.", ["sống", "người"], "lan")],
  roleplay=RP("Your elderly neighbor greets you as you leave home.", "Bà hàng xóm chào bạn khi bạn ra khỏi nhà.", "ba-hoa", R("Cháu đi đâu đấy?", "Cháu đi mô rứa?", "Cháu đi đâu đó?"), [
    opt(R("Dạ, cháu đi chợ ạ. Bà đi đâu đấy ạ?", "Dạ, cháu đi chợ ạ. Bà đi mô rứa ạ?", "Dạ, cháu đi chợ ạ. Bà đi đâu đó ạ?"), "I'm going to the market. Where are you off to?", 2, "A short answer and the same friendly question back.", "Trả lời ngắn và hỏi thăm lại — rất tự nhiên."),
    opt("Dạ, cháu đi có việc ạ.", "I'm off to do something.", 1, "Vague is fine — it's a greeting, not a real question.", "Trả lời chung chung cũng được — đây là lời chào."),
    opt("Bà hỏi làm gì?", "Why are you asking?", -2, "That treats a friendly greeting as nosiness — very rude to an elder.", "Coi lời chào là tò mò — rất vô lễ với người lớn tuổi.")]))

LESSONS["numbers"] = dict(xp=30,
  phrases=[
    P("một, hai, ba", "one, two, three", "lan", "Six tones live in these numbers — listen closely to 'ba' (three).", "Sáu thanh điệu nằm trong các con số — nghe kỹ chữ 'ba'."),
    P("bốn, năm, sáu", "four, five, six", "minh"),
    P("bảy, tám, chín, mười", "seven, eight, nine, ten", "lan"),
    P("mười một", "eleven", "minh"),
    P("mười lăm", "fifteen", "lan", "After 'mười', five (năm) becomes 'lăm'.", "Sau 'mười', 'năm' đổi thành 'lăm'."),
    P("hai mươi", "twenty", "minh"),
    P("hai mươi mốt", "twenty-one", "lan", "After 'mươi', one (một) becomes 'mốt'.", "Sau 'mươi', 'một' đổi thành 'mốt'."),
    P("một trăm", "one hundred", "minh"),
    P(R("Số điện thoại của bạn là gì?", "Số điện thoại của bạn là chi?", "Số điện thoại của bạn là gì?"), "What's your phone number?", "nam"),
    P("Không chín tám, bảy sáu năm, bốn ba hai một.", "098 765 4321", "mai", "Phone numbers are read digit by digit, in small groups.", "Số điện thoại được đọc từng số, theo từng nhóm nhỏ."),
  ],
  dialogue=("Nam asks for Mai's phone number", "Nam xin số điện thoại của Mai", [
    ("nam", R("Mai ơi, số điện thoại của bạn là gì?", "Mai ơi, số điện thoại của bạn là chi?", "Mai ơi, số điện thoại của bạn là gì?"), "Mai, what's your phone number?"),
    ("mai", "Không chín tám, bảy sáu năm, bốn ba hai một.", "098 765 4321."),
    ("nam", R("Không chín tám, bảy sáu năm… rồi sao nữa?", "Không chín tám, bảy sáu năm… rồi răng nữa?", "Không chín tám, bảy sáu năm… rồi sao nữa?"), "098 765… then what?"),
    ("mai", "Bốn ba hai một.", "4321."),
    ("nam", R("Cảm ơn bạn! Tối nay mình gọi nhé.", "Cảm ơn bạn! Tối nay mình gọi nghe.", "Cám ơn bạn! Tối nay mình gọi nha."), "Thanks! I'll call you tonight."),
  ]),
  comp=[
    Q("Mai's number ends in…", "Số của Mai kết thúc bằng…", [("4321", "4321"), ("1234", "1234"), ("9876", "9876")]),
    Q("When will Nam call?", "Khi nào Nam gọi?", [("Tonight", "Tối nay"), ("Tomorrow", "Ngày mai"), ("Next week", "Tuần sau")]),
    Q("'Mười lăm' is…", "'Mười lăm' là…", [("15", "15"), ("50", "50"), ("105", "105")]),
  ],
  speak=[0, 4, 6, 7],
  builds=[("one, two, three", "một, hai, ba", ["bốn", "mười"], "lan"),
          ("twenty-one", "hai mươi mốt", ["một", "trăm"], "lan"),
          ("fifteen", "mười lăm", ["năm", "hai"], "lan"),
          ("What's your phone number?", R("Số điện thoại của bạn là gì?", "Số điện thoại của bạn là chi?", "Số điện thoại của bạn là gì?"), ["tên", "bao"], "nam")],
  roleplay=RP("A new classmate wants to stay in touch.", "Một bạn cùng lớp mới muốn giữ liên lạc.", "mai", R("Cho mình xin số điện thoại nhé?", "Cho mình xin số điện thoại nghe?", "Cho mình xin số điện thoại nha?"), [
    opt("Được chứ! Không chín tám, bảy sáu năm, bốn ba hai một.", "Sure! 098 765 4321.", 2, "Friendly, and the number read in groups — easy to note down.", "Vui vẻ và đọc số theo nhóm — dễ ghi lại."),
    opt("Không.", "No.", -1, "A bare 'no' sounds harsh — give a soft reason if you'd rather not.", "Chỉ nói 'không' nghe rất cộc — nếu không muốn cho, hãy từ chối nhẹ nhàng."),
    opt("Số mình là… mình quên rồi.", "My number is… I forgot.", 0, "Everyone can tell it's an excuse.", "Ai cũng biết đó là cái cớ.")]))

LESSONS["market"] = dict(xp=30,
  phrases=[
    P("Bao nhiêu tiền?", "How much is it?", "lan"),
    P(R("Cái này bao nhiêu?", "Cái ni bao nhiêu?", "Cái này bao nhiêu?"), "How much is this one?", "mai", RN("", "Central Vietnam says 'ni' for 'this' (này).", ""), RN("", "Miền Trung nói 'ni' nghĩa là 'này'.", "")),
    P(R("mười nghìn đồng", "mười ngàn đồng", "mười ngàn đồng"), "ten thousand đồng", "lan", RN("", "Here, a thousand is 'ngàn'.", "Here, a thousand is 'ngàn'."), RN("", "Ở đây, một nghìn được nói là 'ngàn'.", "Ở đây, một nghìn được nói là 'ngàn'.")),
    P(R("năm mươi nghìn", "năm mươi ngàn", "năm chục ngàn"), "fifty thousand", "minh", RN("", "", "In the South, 'chục' (ten) is often used: 'năm chục ngàn' is fifty thousand."), RN("", "", "Miền Nam hay dùng 'chục' (mười): 'năm chục ngàn' là năm mươi ngàn.")),
    P(R("Đắt quá!", "Mắc quá!", "Mắc quá!"), "Too expensive!", "lan", RN("", "'Mắc' means expensive.", "'Mắc' means expensive."), RN("", "'Mắc' nghĩa là đắt.", "'Mắc' nghĩa là đắt.")),
    P("Rẻ quá!", "So cheap!", "minh"),
    P("Bớt cho tôi một chút.", "Can you give me a little discount?", "lan"),
    P("Tôi lấy hai cái.", "I'll take two.", "minh"),
    P(R("Cho tôi một cân cam.", "Cho tôi một ký cam.", "Cho tôi một ký cam."), "A kilo of oranges, please.", "lan", RN("'Cân' here means a kilo (it also means 'to weigh').", "'Ký' means a kilo (from 'kilô').", "'Ký' means a kilo (from 'kilô')."), RN("'Cân' ở đây là một ký (cân cũng có nghĩa là đem cân).", "'Ký' là một ký lô.", "'Ký' là một ký lô.")),
    P("Tôi gửi tiền.", "Here's the money.", "minh"),
  ],
  dialogue=("Mai buys oranges at the market", "Mai mua cam ở chợ", [
    ("mai", R("Cô ơi, cam này bao nhiêu tiền một cân?", "Cô ơi, cam ni bao nhiêu tiền một ký?", "Cô ơi, cam này bao nhiêu tiền một ký?"), "How much are these oranges a kilo?"),
    ("ba-hoa", R("Bốn mươi nghìn một cân.", "Bốn mươi ngàn một ký.", "Bốn chục ngàn một ký."), "Forty thousand a kilo."),
    ("mai", R("Đắt quá! Bớt cho cháu một chút đi cô.", "Mắc quá! Bớt cho cháu một chút đi cô.", "Mắc quá! Bớt cho cháu một chút đi cô."), "Too expensive! Can you give me a little discount?"),
    ("ba-hoa", R("Thôi, ba mươi lăm nghìn nhé.", "Thôi, ba mươi lăm ngàn nghe.", "Thôi, ba chục lăm ngàn nha."), "Alright, thirty-five thousand."),
    ("mai", R("Dạ, cho cháu hai cân.", "Dạ, cho cháu hai ký.", "Dạ, cho cháu hai ký."), "Okay, two kilos please."),
    ("ba-hoa", R("Bảy mươi nghìn. Cảm ơn cháu!", "Bảy mươi ngàn. Cảm ơn cháu!", "Bảy chục ngàn. Cám ơn cháu!"), "Seventy thousand. Thank you!"),
  ]),
  comp=[
    Q("What was the first price?", "Giá ban đầu là bao nhiêu?", [("40,000 a kilo", "40.000 một ký"), ("35,000 a kilo", "35.000 một ký"), ("70,000 a kilo", "70.000 một ký")]),
    Q("How many kilos does Mai buy?", "Mai mua mấy ký?", [("2", "2"), ("1", "1"), ("3", "3")]),
    Q("How much does Mai pay in total?", "Mai trả tổng cộng bao nhiêu?", [("70,000 đồng", "70.000 đồng"), ("80,000 đồng", "80.000 đồng"), ("35,000 đồng", "35.000 đồng")]),
  ],
  speak=[0, 4, 6, 7],
  builds=[("How much is it?", "Bao nhiêu tiền?", ["quá", "rẻ"], "lan"),
          ("Too expensive!", R("Đắt quá!", "Mắc quá!", "Mắc quá!"), ["rẻ", "bao"], "lan"),
          ("Can you give me a little discount?", "Bớt cho tôi một chút.", ["nhiêu", "lấy"], "lan"),
          ("I'll take two.", "Tôi lấy hai cái.", ["một", "bớt"], "minh")])

LESSONS["food"] = dict(xp=30,
  phrases=[
    P("phở", "phở — rice noodle soup", "lan"),
    P("bánh mì", "bánh mì — Vietnamese baguette sandwich", "minh"),
    P(R("Cho tôi một bát phở.", "Cho tôi một tô phở.", "Cho tôi một tô phở."), "One bowl of phở, please.", "lan", RN("", "A big bowl of noodle soup is a 'tô'.", "A big bowl of noodle soup is a 'tô'."), RN("", "Bát lớn để ăn phở, bún gọi là 'tô'.", "Bát lớn để ăn phở, bún gọi là 'tô'.")),
    P(R("Cho tôi một cái bánh mì.", "Cho tôi một ổ bánh mì.", "Cho tôi một ổ bánh mì."), "One bánh mì, please.", "minh", RN("In the North, a bánh mì is counted with 'cái'.", "A bánh mì is counted with 'ổ' (a loaf).", "A bánh mì is counted with 'ổ' (a loaf)."), RN("Ở miền Bắc, bánh mì được đếm bằng 'cái'.", "Bánh mì được đếm bằng 'ổ'.", "Bánh mì được đếm bằng 'ổ'.")),
    P("Tôi muốn ăn phở bò.", "I'd like beef phở.", "lan"),
    P("Không hành.", "No onions.", "minh"),
    P("Ít cay thôi.", "Just a little spicy.", "lan"),
    P("Ngon quá!", "So delicious!", "minh"),
    P("Tôi no rồi.", "I'm full.", "lan"),
    P("Em ơi!", "Excuse me! (calling a young server)", "minh", "Call a young server 'em ơi', an older one 'anh ơi' or 'chị ơi'.", "Gọi người phục vụ trẻ là 'em ơi', lớn hơn thì 'anh ơi', 'chị ơi'."),
  ],
  dialogue=("Minh orders phở", "Minh gọi phở", [
    ("nam", R("Anh ăn gì ạ?", "Anh ăn chi ạ?", "Anh ăn gì ạ?"), "What would you like?"),
    ("minh", R("Cho anh một bát phở bò.", "Cho anh một tô phở bò.", "Cho anh một tô phở bò."), "A bowl of beef phở, please."),
    ("nam", "Anh có ăn hành không ạ?", "Do you eat onions?"),
    ("minh", "Không hành, ít cay thôi em.", "No onions, just a little spicy."),
    ("nam", "Phở của anh đây ạ.", "Here's your phở."),
    ("minh", R("Cảm ơn em. Ngon quá!", "Cảm ơn em. Ngon quá!", "Cám ơn em. Ngon quá!"), "Thanks. Delicious!"),
  ]),
  comp=[
    Q("What does Minh order?", "Minh gọi món gì?", [("Beef phở", "Phở bò"), ("Chicken phở", "Phở gà"), ("Bánh mì", "Bánh mì")]),
    Q("Does Minh want onions?", "Minh có ăn hành không?", [("No", "Không"), ("Yes", "Có"), ("Extra onions", "Thêm hành")]),
    Q("How spicy does he want it?", "Anh ấy muốn cay thế nào?", [("A little spicy", "Ít cay"), ("Very spicy", "Thật cay"), ("Not spicy at all", "Không cay chút nào")]),
  ],
  speak=[2, 5, 6, 7],
  builds=[("One bowl of phở, please.", R("Cho tôi một bát phở.", "Cho tôi một tô phở.", "Cho tôi một tô phở."), ["hai", "ngon"], "lan"),
          ("I'd like beef phở.", "Tôi muốn ăn phở bò.", ["gà", "uống"], "lan"),
          ("Just a little spicy.", "Ít cay thôi.", ["nhiều", "không"], "lan"),
          ("I'm full.", "Tôi no rồi.", ["đói", "chưa"], "lan")],
  roleplay=RP("At a phở shop, the young server comes to your table.", "Ở quán phở, bạn phục vụ trẻ đến bàn của bạn.", "nam", R("Anh ăn gì ạ?", "Anh ăn chi ạ?", "Anh ăn gì ạ?"), [
    opt(R("Cho anh một bát phở bò, ít cay thôi em nhé.", "Cho anh một tô phở bò, ít cay thôi em nghe.", "Cho anh một tô phở bò, ít cay thôi em nha."), "One beef phở, just a little spicy, please.", 2, "Clear order, friendly 'em' — exactly how locals order.", "Gọi món rõ ràng, xưng 'em' thân thiện — đúng kiểu người bản xứ."),
    opt("Phở! Nhanh lên!", "Phở! Hurry up!", -2, "Bossy and rude — the server will remember you.", "Ra lệnh và bất lịch sự — người phục vụ sẽ nhớ mặt bạn."),
    opt("Một phở.", "One phở.", 0, "Understood, but curt.", "Người ta hiểu, nhưng hơi cộc.")], me="minh"))

LESSONS["drinks"] = dict(xp=30,
  phrases=[
    P("cà phê sữa đá", "iced coffee with condensed milk", "lan"),
    P("cà phê đen", "black coffee", "minh"),
    P("trà đá", "iced tea (often free with a meal)", "lan"),
    P(R("một cốc trà đá", "một ly trà đá", "một ly trà đá"), "a glass of iced tea", "minh", RN("", "A glass or cup is a 'ly'.", "A glass or cup is a 'ly'."), RN("", "Cái cốc ở đây gọi là 'ly'.", "Cái cốc ở đây gọi là 'ly'.")),
    P("không đường", "no sugar", "minh"),
    P("ít đá", "light ice", "lan"),
    P("nước cam", "orange juice", "lan"),
    P("Cho tôi thêm đá.", "More ice, please.", "minh"),
    P("mang đi", "to go", "lan"),
    P(R("Bạn uống gì?", "Bạn uống chi?", "Bạn uống gì?"), "What would you like to drink?", "lan"),
  ],
  dialogue=("Mai and Nam at a café", "Mai và Nam ở quán cà phê", [
    ("lan", R("Hai bạn uống gì?", "Hai bạn uống chi?", "Hai bạn uống gì?"), "What would you two like to drink?"),
    ("mai", R("Cho mình một cà phê sữa đá, ít đá nhé.", "Cho mình một cà phê sữa đá, ít đá nghe.", "Cho mình một cà phê sữa đá, ít đá nha."), "An iced coffee with milk, light ice, please."),
    ("nam", "Mình uống cà phê đen, không đường.", "Black coffee, no sugar, for me."),
    ("lan", "Dạ. Uống ở đây hay mang đi?", "Okay. For here or to go?"),
    ("mai", "Uống ở đây.", "For here."),
    ("nam", R("Cho mình thêm một cốc trà đá nữa.", "Cho mình thêm một ly trà đá nữa.", "Cho mình thêm một ly trà đá nữa."), "And a glass of iced tea too, please."),
  ]),
  comp=[
    Q("What does Mai order?", "Mai gọi gì?", [("Iced milk coffee, less ice", "Cà phê sữa đá, ít đá"), ("Black coffee", "Cà phê đen"), ("Orange juice", "Nước cam")]),
    Q("How does Nam take his coffee?", "Nam uống cà phê thế nào?", [("Black, no sugar", "Đen, không đường"), ("With milk", "Có sữa"), ("With extra sugar", "Thêm đường")]),
    Q("Are they taking their drinks away?", "Họ có mang đồ uống đi không?", [("No, they drink there", "Không, họ uống tại quán"), ("Yes", "Có"), ("Only Nam does", "Chỉ Nam mang đi")]),
  ],
  speak=[0, 7, 4, 9],
  builds=[("a glass of iced tea", R("một cốc trà đá", "một ly trà đá", "một ly trà đá"), ["sữa", "đen"], "minh"),
          ("black coffee, no sugar", "cà phê đen, không đường", ["sữa", "đá"], "minh"),
          ("What would you like to drink?", R("Bạn uống gì?", "Bạn uống chi?", "Bạn uống gì?"), ["ăn", "đâu"], "lan"),
          ("More ice, please.", "Cho tôi thêm đá.", ["ít", "nước"], "minh")],
  roleplay=RP("After coffee, your friend Mai reaches for the bill.", "Uống cà phê xong, Mai giành trả tiền.", "mai", R("Để mình trả nhé!", "Để mình trả nghe!", "Để mình trả nha!"), [
    opt("Thôi, hôm nay để mình mời, lần sau bạn mời nhé!", "No, today's on me — you can treat me next time!", 2, "The friendly 'fight' over the bill — and a promise of next time.", "'Giành' trả tiền vui vẻ và hẹn lần sau — rất Việt Nam."),
    opt("Ừ, bạn trả đi.", "Okay, you pay.", 0, "Fine between close friends, but a little too quick.", "Bạn thân thì không sao, nhưng nhận lời hơi nhanh."),
    opt("Không, tôi tự trả phần của tôi.", "No, I'll pay for my own.", -1, "Splitting is fine, but this sounds cold and formal.", "Chia tiền không sao, nhưng câu này nghe lạnh lùng, khách sáo.")]))

LESSONS["family"] = dict(xp=30,
  phrases=[
    P(R("bố", "ba", "ba"), "dad", "minh", RN("", "", ""), RN("", "", "")),
    P(R("mẹ", "mạ", "má"), "mom", "mai", RN("", "'Mạ' means mom in Huế and much of Central Vietnam.", "'Má' means mom in the South."), RN("", "'Mạ' là mẹ, cách gọi ở Huế và nhiều vùng miền Trung.", "'Má' là mẹ, cách gọi ở miền Nam.")),
    P("ông, bà", "grandfather, grandmother", "minh"),
    P("anh trai", "older brother", "mai"),
    P("chị gái", "older sister", "nam"),
    P("em gái", "younger sister", "mai"),
    P(R("Đây là mẹ tôi.", "Đây là mạ tôi.", "Đây là má tôi."), "This is my mom.", "mai"),
    P("Nhà bạn có mấy người?", "How many people are in your family?", "lan"),
    P("Nhà tôi có bốn người.", "There are four people in my family.", "minh"),
    P("Tôi có một em trai.", "I have a younger brother.", "mai"),
  ],
  dialogue=("Mai shows Nam a family photo", "Mai cho Nam xem ảnh gia đình", [
    ("nam", R("Ảnh gia đình bạn à?", "Hình gia đình bạn hả?", "Hình gia đình bạn hả?"), "Is this your family photo?"),
    ("mai", R("Ừ. Đây là bố mẹ mình.", "Ừ. Đây là ba mạ mình.", "Ừ. Đây là ba má mình."), "Yes. These are my parents."),
    ("nam", "Còn đây là ai?", "And who's this?"),
    ("mai", "Đây là ông bà mình, và em trai mình.", "These are my grandparents, and my younger brother."),
    ("nam", "Nhà bạn có mấy người?", "How many people are in your family?"),
    ("mai", "Nhà mình có sáu người.", "There are six of us."),
  ]),
  comp=[
    Q("Who is in the photo?", "Trong ảnh có ai?", [("Parents, grandparents and a younger brother", "Bố mẹ, ông bà và em trai"), ("Only her parents", "Chỉ có bố mẹ"), ("Mai's friends", "Bạn của Mai")]),
    Q("How many people are in Mai's family?", "Nhà Mai có mấy người?", [("6", "6"), ("4", "4"), ("5", "5")]),
    Q("'Ảnh' (North) and 'hình' (South) both mean…", "'Ảnh' (Bắc) và 'hình' (Nam) đều có nghĩa là…", [("photo", "tấm ảnh"), ("house", "ngôi nhà"), ("family", "gia đình")]),
  ],
  speak=[6, 8, 9, 2],
  builds=[("This is my mom.", R("Đây là mẹ tôi.", "Đây là mạ tôi.", "Đây là má tôi."), ["bà", "anh"], "mai"),
          ("I have a younger brother.", "Tôi có một em trai.", ["gái", "chị"], "mai"),
          ("There are four people in my family.", "Nhà tôi có bốn người.", ["mấy", "năm"], "minh"),
          ("How many people are in your family?", "Nhà bạn có mấy người?", ["bốn", "ai"], "lan")],
  roleplay=RP("At a family lunch, Grandma Hoa asks you a very Vietnamese question.", "Trong bữa cơm gia đình, bà Hoa hỏi bạn một câu rất 'Việt Nam'.", "ba-hoa", "Cháu có người yêu chưa?", [
    opt("Dạ, cháu chưa ạ. Bà đừng lo, từ từ rồi tính ạ.", "Not yet. Don't worry, grandma — all in good time.", 2, "Personal questions from elders show care. A light, polite answer keeps everyone happy.", "Câu hỏi riêng tư của người lớn là sự quan tâm. Trả lời nhẹ nhàng, lễ phép là vui cả nhà."),
    opt("Chuyện riêng của cháu ạ!", "That's my private business!", -2, "Too sharp — grandma meant it kindly.", "Quá gay gắt — bà hỏi vì thương."),
    opt("Dạ…", "Um…", 0, "Polite, but leaves an awkward silence.", "Lễ phép nhưng để lại một khoảng im lặng ngượng ngùng.")]))

LESSONS["tet"] = dict(xp=35,
  phrases=[
    P("Chúc mừng năm mới!", "Happy New Year!", "mai"),
    P("An khang thịnh vượng!", "Peace, health and prosperity!", "ong-hung"),
    P("Vạn sự như ý!", "May everything go as you wish!", "mai"),
    P("Chúc ông bà sống lâu trăm tuổi!", "(to grandparents) May you live to a hundred!", "mai"),
    P("lì xì", "lucky money in a red envelope", "mai"),
    P(R("bánh chưng", "bánh tét", "bánh tét"), "sticky rice cake", "mai", RN("In the North, families wrap square bánh chưng for Tết.", "Here, families roll log-shaped bánh tét for Tết.", "Here, families roll log-shaped bánh tét for Tết."), RN("Ở miền Bắc, nhà nào cũng gói bánh chưng vuông để đón Tết.", "Ở đây, mọi nhà gói bánh tét dài để đón Tết.", "Ở đây, mọi nhà gói bánh tét dài để đón Tết.")),
    P(R("hoa đào", "hoa mai", "hoa mai"), "Tết blossom (peach in the North, yellow apricot in Central and Southern Vietnam)", "lan"),
    P("mâm ngũ quả", "the five-fruit tray on the family altar", "ong-hung"),
    P("Tết này bạn có về quê không?", "Are you going home for Tết?", "lan"),
    P("Năm mới vui vẻ!", "Have a happy new year!", "ong-hung"),
  ],
  dialogue=("Tết morning at grandma's house", "Sáng mùng Một ở nhà bà", [
    ("mai", "Cháu chúc bà năm mới sống lâu trăm tuổi ạ!", "Happy New Year, grandma — may you live to a hundred!"),
    ("ba-hoa", R("Cảm ơn cháu. Bà chúc cháu học giỏi, vạn sự như ý!", "Cảm ơn cháu. Bà chúc cháu học giỏi, vạn sự như ý!", "Cám ơn cháu. Bà chúc cháu học giỏi, vạn sự như ý!"), "Thank you. I wish you good grades and everything you hope for!"),
    ("ba-hoa", "Đây, lì xì cho cháu.", "Here's some lucky money for you."),
    ("mai", R("Cháu cảm ơn bà ạ!", "Cháu cảm ơn bà ạ!", "Cháu cám ơn bà ạ!"), "Thank you, grandma!"),
    ("ba-hoa", R("Ăn miếng bánh chưng đi cháu.", "Ăn miếng bánh tét đi cháu.", "Ăn miếng bánh tét đi cháu."), "Have a piece of sticky rice cake."),
    ("mai", "Dạ, ngon quá bà ơi!", "Mmm, it's delicious, grandma!"),
  ]),
  comp=[
    Q("What does Mai wish her grandmother?", "Mai chúc bà điều gì?", [("A long life", "Sống lâu"), ("Good grades", "Học giỏi"), ("Lots of money", "Nhiều tiền")]),
    Q("What does grandma give Mai?", "Bà cho Mai gì?", [("Lucky money", "Tiền lì xì"), ("A cake", "Một cái bánh"), ("Flowers", "Hoa")]),
    Q("What does grandma offer her to eat?", "Bà mời Mai ăn gì?", [("Sticky rice cake", "Bánh chưng / bánh tét"), ("Phở", "Phở"), ("Fruit", "Trái cây")]),
  ],
  speak=[0, 1, 2, 3],
  builds=[("Happy New Year!", "Chúc mừng năm mới!", ["tạm", "biệt"], "mai"),
          ("May everything go as you wish!", "Vạn sự như ý!", ["mới", "năm"], "mai"),
          ("Lucky money for you.", "Lì xì cho cháu.", ["bà", "bánh"], "ba-hoa"),
          ("Are you going home for Tết?", "Tết này bạn có về quê không?", ["đi", "chợ"], "lan")],
  roleplay=RP("On Tết morning, Grandma Hoa hands you a red envelope.", "Sáng mùng Một, bà Hoa đưa bạn một phong bao lì xì.", "ba-hoa", "Lì xì cho cháu này.", [
    opt("Cháu cảm ơn bà ạ! Cháu chúc bà sống lâu trăm tuổi!", "Thank you, grandma! May you live to a hundred!", 2, "Take it with both hands, thank her and wish her well — and open it later, not in front of her.", "Nhận bằng hai tay, cảm ơn và chúc lại — mở phong bao sau, đừng mở trước mặt bà."),
    opt("Bao nhiêu tiền vậy bà?", "How much is in it?", -2, "Asking the amount (or opening it on the spot) is very impolite.", "Hỏi bao nhiêu tiền (hay mở ngay) là rất bất lịch sự."),
    opt("Thôi, cháu không lấy đâu.", "No, I can't take it.", 0, "A polite refusal is fine once, but then accept — refusing lucky money too hard can seem unlucky.", "Từ chối một lần cho lịch sự thì được, nhưng rồi nên nhận — từ chối lì xì quá mức lại thành kém may.")], me="mai"))

# ============================================================== A2
LESSONS["directions"] = dict(xp=35,
  phrases=[
    P("Xin lỗi, cho tôi hỏi một chút.", "Excuse me, may I ask you something?", "lan"),
    P(R("Chợ ở đâu?", "Chợ ở mô?", "Chợ ở đâu?"), "Where is the market?", "lan", RN("", "In Central Vietnam, 'mô' means 'where' (đâu).", ""), RN("", "Ở miền Trung, 'mô' nghĩa là 'đâu'.", "")),
    P("Đi thẳng.", "Go straight.", "minh"),
    P(R("Rẽ trái.", "Quẹo trái.", "Quẹo trái."), "Turn left.", "minh", RN("", "'Quẹo' means 'turn'.", "'Quẹo' means 'turn'."), RN("", "'Quẹo' nghĩa là 'rẽ'.", "'Quẹo' nghĩa là 'rẽ'.")),
    P(R("Rẽ phải.", "Quẹo phải.", "Quẹo phải."), "Turn right.", "minh"),
    P("ở ngã tư", "at the intersection", "lan"),
    P("ở bên phải", "on the right", "lan"),
    P("Có xa không?", "Is it far?", "minh"),
    P("Đi bộ mười phút.", "It's a ten-minute walk.", "lan"),
    P(RE_TRAI, "Go straight, then turn left.", "minh"),
  ],
  dialogue=("Nam asks Grandma Hoa the way", "Nam hỏi đường bà Hoa", [
    ("nam", R("Cháu chào bà! Cho cháu hỏi, bưu điện ở đâu ạ?", "Cháu chào bà! Cho cháu hỏi, bưu điện ở mô ạ?", "Cháu chào bà! Cho cháu hỏi, bưu điện ở đâu ạ?"), "Excuse me! Could you tell me where the post office is?"),
    ("ba-hoa", R("Cháu đi thẳng đường này, đến ngã tư thì rẽ trái.", "Cháu đi thẳng đường ni, đến ngã tư thì quẹo trái.", "Con đi thẳng đường này, tới ngã tư thì quẹo trái."), "Go straight down this street, then turn left at the intersection."),
    ("nam", "Dạ, có xa không bà?", "Is it far?"),
    ("ba-hoa", "Không xa đâu, đi bộ mười phút thôi. Bưu điện ở bên phải.", "Not far — just a ten-minute walk. It's on the right."),
    ("nam", R("Dạ, cháu cảm ơn bà ạ!", "Dạ, cháu cảm ơn bà ạ!", "Dạ, con cám ơn bà ạ!"), "Thank you very much!"),
  ]),
  comp=[
    Q("Where is Nam going?", "Nam muốn đến đâu?", [("The post office", "Bưu điện"), ("The market", "Chợ"), ("A school", "Trường học")]),
    Q("Where should he turn?", "Nam phải rẽ ở đâu?", [("Left at the crossroads", "Rẽ trái ở ngã tư"), ("Right at the crossroads", "Rẽ phải ở ngã tư"), ("He doesn't turn", "Không cần rẽ")]),
    Q("How far is it?", "Có xa không?", [("A ten-minute walk", "Đi bộ mười phút"), ("An hour", "Một tiếng"), ("Next door", "Ngay bên cạnh")]),
  ],
  speak=[0, 1, 9, 7],
  builds=[("Go straight, then turn left.", RE_TRAI, ["phải", "chợ"], "minh"),
          ("Is it far?", "Có xa không?", ["gần", "đâu"], "minh"),
          ("It's a ten-minute walk.", "Đi bộ mười phút.", ["xe", "giờ"], "lan"),
          ("Where is the market?", R("Chợ ở đâu?", "Chợ ở mô?", "Chợ ở đâu?"), ["xa", "đi"], "lan")],
  roleplay=RP("You need directions from an elderly shopkeeper who is busy.", "Bạn cần hỏi đường một ông chủ tiệm lớn tuổi đang bận.", "ong-hung", R("Cháu cần gì đấy?", "Cháu cần chi đó?", "Con cần gì đó?"), [
    opt("Dạ, cháu xin lỗi, cho cháu hỏi đường một chút được không ạ?", "Sorry to bother you — could I ask for directions?", 2, "An apology, 'cháu' and 'ạ' — very polite to an elder.", "Xin lỗi, xưng 'cháu', thêm 'ạ' — rất lễ phép với người lớn tuổi."),
    opt("Ê, bưu điện ở đâu?", "Hey, where's the post office?", -2, "'Ê' to an elderly man is very rude.", "Gọi 'ê' với người lớn tuổi là rất vô lễ."),
    opt("Bưu điện?", "Post office?", 0, "He'll probably help, but it sounds abrupt.", "Ông có thể vẫn chỉ, nhưng câu hỏi quá cộc.")]))

# ============================================================== B1
LESSONS["weekend"] = dict(xp=40,
  phrases=[
    P(R("Cuối tuần rồi bạn làm gì?", "Cuối tuần rồi bạn làm chi?", "Cuối tuần rồi bạn làm gì?"), "What did you do last weekend?", "mai", "'Mình' is a friendly 'I' between friends; 'tôi' is more neutral.", "'Mình' là cách xưng thân mật giữa bạn bè; 'tôi' trung tính hơn."),
    P("Cuối tuần rồi mình đi Vũng Tàu.", "Last weekend I went to Vũng Tàu.", "mai", "There are no tenses: time words like 'rồi', 'đã' and 'hồi đó' show when things happened.", "Tiếng Việt không chia động từ: các từ như 'rồi', 'đã', 'hồi đó' cho biết thời gian."),
    P("Mình đã ăn hải sản, vui lắm.", "I ate seafood — it was so much fun.", "mai"),
    P("Mình vừa mới về tối qua.", "I just got back last night.", "nam", "'Vừa mới' = just (a moment ago).", "'Vừa mới' nghĩa là mới xảy ra gần đây."),
    P("Hồi đó trời mưa to lắm.", "It was pouring at the time.", "mai"),
    P("Mình đi với mấy người bạn.", "I went with a few friends.", "nam"),
    P(R("Bọn mình đi bằng xe máy.", "Tụi mình đi bằng xe máy.", "Tụi mình đi bằng xe máy."), "We went by motorbike.", "nam", RN("'Bọn mình' is a friendly 'we'.", "'Tụi mình' is a friendly 'we'.", "'Tụi mình' is a friendly 'we'."), RN("'Bọn mình' là 'chúng mình', nói với bạn bè.", "'Tụi mình' là 'chúng mình', nói với bạn bè.", "'Tụi mình' là 'chúng mình', nói với bạn bè.")),
    P("Mệt nhưng vui.", "Tiring but fun.", "mai"),
    P("Chuyến đi vui không?", "Was the trip fun?", "nam"),
    P(R("Lần sau đi cùng nhé!", "Lần sau đi cùng nghe!", "Lần sau đi cùng nha!"), "Come with us next time!", "mai"),
  ],
  dialogue=("Monday morning: Nam asks Mai about her weekend", "Sáng thứ hai: Nam hỏi Mai về cuối tuần", [
    ("nam", R("Cuối tuần rồi bạn làm gì?", "Cuối tuần rồi bạn làm chi?", "Cuối tuần rồi bạn làm gì?"), "What did you do last weekend?"),
    ("mai", "Mình đi Vũng Tàu với mấy người bạn.", "I went to Vũng Tàu with a few friends."),
    ("nam", "Chuyến đi vui không?", "Was it fun?"),
    ("mai", R("Vui lắm! Bọn mình đã tắm biển và ăn hải sản.", "Vui lắm! Tụi mình đã tắm biển và ăn hải sản.", "Vui lắm! Tụi mình đã tắm biển và ăn hải sản."), "So much fun! We swam in the ocean and ate seafood."),
    ("mai", "Nhưng hôm chủ nhật trời mưa to quá.", "But on Sunday it poured."),
    ("nam", R("Tiếc thế!", "Tiếc rứa!", "Tiếc vậy!"), "That's too bad!"),
    ("mai", R("Ừ, mình vừa mới về tối qua, mệt nhưng vui. Lần sau đi cùng nhé!", "Ừ, mình vừa mới về tối qua, mệt nhưng vui. Lần sau đi cùng nghe!", "Ừ, mình vừa mới về tối qua, mệt nhưng vui. Lần sau đi cùng nha!"), "Yeah, I just got back last night — tiring but fun. Come with us next time!"),
  ]),
  comp=[
    Q("Who did Mai go with?", "Mai đi với ai?", [("A few friends", "Mấy người bạn"), ("Her family", "Gia đình"), ("Nobody", "Đi một mình")]),
    Q("What did they do?", "Họ đã làm gì?", [("Swam and ate seafood", "Tắm biển và ăn hải sản"), ("Climbed a mountain", "Leo núi"), ("Went shopping", "Đi mua sắm")]),
    Q("When did Mai get back?", "Mai về khi nào?", [("Last night", "Tối qua"), ("This morning", "Sáng nay"), ("On Sunday morning", "Sáng chủ nhật")]),
  ],
  speak=[1, 3, 7, 9],
  builds=[("Last weekend I went to Vũng Tàu.", "Cuối tuần rồi mình đi Vũng Tàu.", ["này", "sẽ"], "mai"),
          ("I just got back last night.", "Mình vừa mới về tối qua.", ["sẽ", "mai"], "nam"),
          ("Tiring but fun.", "Mệt nhưng vui.", ["buồn", "và"], "mai"),
          ("I went with a few friends.", "Mình đi với mấy người bạn.", ["gia", "đình"], "nam")],
  roleplay=RP("On Monday, your colleague Minh asks about your weekend.", "Sáng thứ hai, đồng nghiệp Minh hỏi về cuối tuần của bạn.", "minh", R("Cuối tuần của em thế nào?", "Cuối tuần của em răng rồi?", "Cuối tuần của em sao rồi?"), [
    opt("Dạ vui lắm anh ạ, em đi Vũng Tàu. Còn anh?", "Great, thanks — I went to Vũng Tàu. And you?", 2, "A short story and a question back — small talk done right.", "Kể ngắn rồi hỏi lại — chuyện phiếm đúng cách."),
    opt("Bình thường.", "Nothing special.", 0, "Fine, but it ends the conversation.", "Không sao, nhưng câu chuyện dừng luôn ở đó."),
    opt("Sao anh tò mò thế?", "Why are you so nosy?", -2, "It's just friendly small talk — this sounds hostile.", "Đây chỉ là hỏi thăm — câu trả lời nghe rất gay gắt.")]))

# ============================================================== B2
LESSONS["opinions"] = dict(xp=45,
  phrases=[
    P("Theo mình thì kế hoạch này ổn.", "In my opinion, this plan works.", "lan", "'Thì' links the topic to what you say about it — very common in speech.", "'Thì' nối chủ đề với điều mình nói về nó — rất hay dùng khi nói."),
    P("Mình đồng ý một phần, nhưng mà…", "I partly agree, but…", "minh"),
    P("Bạn nói cũng có lý.", "You have a point.", "lan"),
    P("Hơn nữa, chi phí cũng thấp.", "On top of that, it's cheap too.", "minh"),
    P("Mình thấy hơi lo một chút.", "I'm a little worried.", "lan", "'Hơi … một chút' softens a negative feeling.", "'Hơi … một chút' làm nhẹ đi cảm xúc tiêu cực."),
    P(R("Ý bạn là sao?", "Ý bạn là răng?", "Ý bạn là sao?"), "What do you mean?", "minh"),
    P("Nói cách khác, …", "In other words, …", "lan"),
    P("Mình có một ý này.", "I have an idea.", "minh"),
    P("Mình xin phép nói thêm một ý.", "Can I add something?", "lan"),
    P("Tóm lại là…", "In short…", "minh"),
  ],
  dialogue=("A team meeting about a new shop", "Cuộc họp nhóm về cửa hàng mới", [
    ("ong-hung", "Theo anh thì mình nên mở thêm một cửa hàng ở Đà Nẵng.", "I think we should open another shop in Đà Nẵng."),
    ("lan", "Anh nói cũng có lý. Thị trường Đà Nẵng đang phát triển.", "You have a point. The Đà Nẵng market is growing."),
    ("minh", "Em đồng ý một phần, nhưng mà tiền thuê nhà ở đó khá cao.", "I partly agree, but rent there is quite high."),
    ("ong-hung", R("Ý em là sao?", "Ý em là răng?", "Ý em là sao?"), "What do you mean?"),
    ("minh", "Nói cách khác, mình nên bán online trước, rồi mới mở cửa hàng.", "In other words, we should sell online first, then open a shop."),
    ("lan", "Em xin phép nói thêm một ý: bán online thì chi phí thấp hơn.", "Can I add something? Selling online costs less."),
    ("ong-hung", "Tóm lại là mình thử bán online ba tháng trước. Mọi người đồng ý không?", "So we'll try selling online for three months first. Does everyone agree?"),
  ]),
  comp=[
    Q("What does Mr Hùng suggest first?", "Ban đầu anh Hùng đề xuất gì?", [("Opening a shop in Đà Nẵng", "Mở cửa hàng ở Đà Nẵng"), ("Closing a shop", "Đóng một cửa hàng"), ("Hiring more staff", "Tuyển thêm người")]),
    Q("What worries Minh?", "Minh lo điều gì?", [("The rent is high", "Tiền thuê nhà cao"), ("There are no customers", "Không có khách"), ("It's too far", "Quá xa")]),
    Q("What do they decide?", "Cuối cùng họ quyết định gì?", [("Try selling online for three months", "Thử bán online ba tháng"), ("Open the shop now", "Mở cửa hàng ngay"), ("Do nothing", "Không làm gì")]),
  ],
  speak=[0, 2, 1, 8],
  builds=[("In my opinion, this plan works.", "Theo mình thì kế hoạch này ổn.", ["không", "nhưng"], "lan"),
          ("You have a point.", "Bạn nói cũng có lý.", ["sai", "không"], "lan"),
          ("Can I add something?", "Mình xin phép nói thêm một ý.", ["bớt", "hỏi"], "lan"),
          ("I'm a little worried.", "Mình thấy hơi lo một chút.", ["vui", "rất"], "lan")])

# ============================================================== C1
LESSONS["idioms"] = dict(xp=50,
  phrases=[
    P("Nước đến chân mới nhảy.", "Leaving things to the last minute.", "ba-hoa", lit="Only jumping when the water reaches your feet."),
    P("Đứng núi này trông núi nọ.", "Never happy with what you have; the grass is always greener.", "ong-hung", lit="Standing on this mountain, gazing at that one."),
    P("Mất bò mới lo làm chuồng.", "Acting too late, after the damage is done.", "ba-hoa", lit="Building the barn only after the cow is gone."),
    P("Ăn cháo đá bát.", "Being ungrateful to someone who helped you.", "ong-hung", lit="Eating the porridge, then kicking the bowl."),
    P("Một nghề cho chín còn hơn chín nghề.", "It's better to master one skill than to dabble in many.", "ba-hoa", lit="One trade done well beats nine trades."),
    P("Ăn quả nhớ kẻ trồng cây.", "Be grateful to the people who made your good fortune possible.", "ong-hung", lit="When you eat the fruit, remember who planted the tree."),
    P("Có công mài sắt, có ngày nên kim.", "Keep at it and you'll get there; persistence pays off.", "ba-hoa", lit="Grind an iron bar long enough and one day it becomes a needle."),
    P("Chậm mà chắc.", "Going slowly and carefully gets the job done right.", "ong-hung", lit="Slow but sure."),
    P("Nói gần nói xa chẳng qua nói thật.", "Don't beat around the bush; just tell the truth.", "ba-hoa", lit="Talking around it, near and far, is no better than telling the truth."),
    P("Đi một ngày đàng, học một sàng khôn.", "Traveling teaches you a lot.", "ong-hung", lit="Travel for a day, gain a basketful of wisdom."),
  ],
  dialogue=("Nam asks his grandmother for advice", "Nam xin bà lời khuyên", [
    ("nam", "Bà ơi, cháu muốn bỏ việc để học một nghề khác.", "Grandma, I want to quit my job and learn a different trade."),
    ("ba-hoa", R("Năm ngoái cháu cũng nói thế. Đứng núi này trông núi nọ mãi à?", "Năm ngoái cháu cũng nói rứa. Đứng núi này trông núi nọ mãi à?", "Năm ngoái cháu cũng nói vậy. Đứng núi này trông núi nọ hoài hả?"), "You said that last year too. Always thinking the grass is greener?"),
    ("nam", "Nhưng công việc bây giờ chán quá bà ạ.", "But my job is so boring now."),
    ("ba-hoa", "Bà nghĩ một nghề cho chín còn hơn chín nghề.", "I think it's better to master one trade than dabble in nine."),
    ("nam", "Cháu sợ đến lúc nhận ra thì đã muộn.", "I'm afraid that by the time I realize, it'll be too late."),
    ("ba-hoa", "Thì cháu cứ học thêm từ bây giờ, đừng để nước đến chân mới nhảy.", "Then start learning now — don't wait until the water reaches your feet."),
    ("nam", "Dạ, chậm mà chắc. Cháu hiểu rồi ạ.", "Slow but sure. I understand."),
  ]),
  comp=[
    Q("What does Nam want to do?", "Nam muốn làm gì?", [("Quit his job", "Bỏ việc"), ("Ask for a raise", "Xin tăng lương"), ("Move house", "Chuyển nhà")]),
    Q("What is grandma's main advice?", "Lời khuyên chính của bà là gì?", [("Master one trade first", "Giỏi một nghề trước đã"), ("Quit right away", "Nghỉ việc ngay"), ("Travel the world", "Đi du lịch")]),
    Q("'Đừng để nước đến chân mới nhảy' tells Nam to…", "'Đừng để nước đến chân mới nhảy' khuyên Nam…", [("prepare early", "chuẩn bị sớm"), ("go swimming", "đi bơi"), ("wait for a flood", "chờ lũ")]),
  ],
  speak=[0, 4, 7, 6],
  builds=[("Building the barn after the cow is gone.", "Mất bò mới lo làm chuồng.", ["trâu", "nhà"], "ba-hoa"),
          ("Slow but sure.", "Chậm mà chắc.", ["nhanh", "vội"], "ong-hung"),
          ("Master one trade rather than nine.", "Một nghề cho chín còn hơn chín nghề.", ["mười", "việc"], "ba-hoa"),
          ("Travel for a day, gain a basketful of wisdom.", "Đi một ngày đàng, học một sàng khôn.", ["năm", "dại"], "ong-hung")])

# ============================================================== C2
LESSONS["cadao"] = dict(xp=55,
  phrases=[
    P("Công cha như núi Thái Sơn, nghĩa mẹ như nước trong nguồn chảy ra.", "Parents' love and sacrifice are endless, so be grateful to them.", "ba-hoa", "A lục bát couplet (6 + 8 syllables) that every Vietnamese child learns.", "Câu lục bát (6 + 8 chữ) mà trẻ em Việt Nam nào cũng thuộc.", lit="A father's merit is like Mount Thái Sơn; a mother's love is like water flowing from the spring."),
    P("Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn.", "People of one land should look after each other.", "ong-hung", "This is the 'đồng bào' spirit in a song: gourd and squash are different plants, yet they share one trellis, just as Vietnamese people from every region share one homeland and look after each other like siblings.", "Đây chính là tinh thần 'đồng bào' trong câu hát: bầu và bí khác giống mà chung một giàn, như người Việt mọi miền chung một quê hương, thương nhau như anh em một nhà.", lit="Gourd, care for the squash: you're different kinds, but you share one trellis."),
    P("Nhiễu điều phủ lấy giá gương, người trong một nước phải thương nhau cùng.", "People of the same country should protect and care for each other.", "ba-hoa", "Red silk wraps the mirror stand to keep it safe, and people of one country protect each other the same way. Vietnamese call each other 'đồng bào', born of the same mother, and this verse comes back every time the whole country joins hands to help people through hard times.", "Tấm nhiễu đỏ phủ lấy giá gương để giữ gìn, người trong một nước cũng che chở cho nhau như thế. Người Việt gọi nhau là 'đồng bào', cùng một mẹ sinh ra, và câu ca dao này lại vang lên mỗi khi cả nước chung tay giúp đỡ người gặp hoạn nạn.", lit="Red silk covers the mirror stand; people of one country must love one another."),
    P("Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao.", "Unity is strength: together we can do what no one can do alone.", "ong-hung", lit="One tree can't make a hill; three trees together make a high mountain."),
    P("Uống nước nhớ nguồn.", "Be grateful for where your blessings come from.", "ba-hoa", lit="When you drink water, remember its source."),
    P("Ăn quả nhớ kẻ trồng cây.", "Be grateful to the people who made your good fortune possible.", "ong-hung", lit="When you eat the fruit, remember who planted the tree."),
    P("Không thầy đố mày làm nên.", "No one succeeds without a teacher, so respect your teachers.", "ong-hung", lit="Without a teacher, I dare you to make it."),
    P("Lời chào cao hơn mâm cỗ.", "Good manners matter more than fancy food or gifts.", "ba-hoa", lit="A greeting is worth more than a tray of feast food."),
    P("Thương người như thể thương thân.", "Love others as you love yourself.", "ba-hoa", lit="Love people as if you were loving your own body."),
    P("Học ăn, học nói, học gói, học mở.", "Learn good manners in everything you do.", "ong-hung", lit="Learn to eat, learn to speak, learn to wrap, learn to unwrap."),
  ],
  dialogue=("A Teachers' Day reunion", "Buổi họp lớp ngày Nhà giáo", [
    ("lan", "Nhân ngày Nhà giáo Việt Nam, em xin chúc thầy luôn mạnh khoẻ.", "On Vietnamese Teachers' Day, I wish you good health, teacher."),
    ("ong-hung", R("Cảm ơn em. Lâu lắm rồi thầy mới gặp lại lớp mình.", "Cảm ơn em. Lâu lắm rồi thầy mới gặp lại lớp mình.", "Cám ơn em. Lâu lắm rồi thầy mới gặp lại lớp mình."), "Thank you. It's been so long since I've seen our class."),
    ("lan", R("Dạ, không thầy đố mày làm nên. Bọn em có ngày hôm nay là nhờ thầy.", "Dạ, không thầy đố mày làm nên. Tụi em có ngày hôm nay là nhờ thầy.", "Dạ, không thầy đố mày làm nên. Tụi em có ngày hôm nay là nhờ thầy."), "As the saying goes, without a teacher we'd never have made it. We owe today to you."),
    ("ong-hung", "Thầy chỉ mong các em đoàn kết, giúp đỡ nhau.", "I only hope you stay united and help one another."),
    ("ong-hung", "Một cây làm chẳng nên non, ba cây chụm lại nên hòn núi cao mà.", "One tree can't make a hill; three together make a mountain, after all."),
    ("lan", "Dạ, uống nước nhớ nguồn, cả lớp sẽ luôn nhớ thầy ạ.", "Yes — we'll always remember where we came from, and always remember you."),
  ]),
  comp=[
    Q("What is the occasion?", "Đây là dịp gì?", [("Vietnamese Teachers' Day", "Ngày Nhà giáo Việt Nam"), ("Tết", "Tết"), ("A wedding", "Đám cưới")]),
    Q("What does the teacher hope for?", "Thầy mong điều gì?", [("That the students stay united", "Học trò đoàn kết"), ("That they get rich", "Học trò giàu có"), ("That they move abroad", "Học trò ra nước ngoài")]),
    Q("Which saying expresses gratitude?", "Câu nào nói về lòng biết ơn?", [("Uống nước nhớ nguồn", "Uống nước nhớ nguồn"), ("Một cây làm chẳng nên non", "Một cây làm chẳng nên non"), ("Học ăn, học nói", "Học ăn, học nói")]),
  ],
  speak=[4, 6, 7, 8],
  builds=[("A father's merit is like Mount Thái Sơn.", "Công cha như núi Thái Sơn", ["sông", "biển"], "ba-hoa"),
          ("A greeting is worth more than a feast.", "Lời chào cao hơn mâm cỗ.", ["thấp", "bát"], "ba-hoa"),
          ("Love others as you love yourself.", "Thương người như thể thương thân.", ["ghét", "mình"], "ba-hoa"),
          ("When you drink water, remember its source.", "Uống nước nhớ nguồn.", ["quên", "sông"], "ba-hoa")],
  roleplay=RP("At the reunion your old teacher invites you to say a few words.", "Ở buổi họp lớp, thầy cũ mời bạn nói vài lời.", "ong-hung", "Em có muốn nói vài lời không?", [
    opt("Dạ, uống nước nhớ nguồn, cả lớp xin cảm ơn thầy đã dạy dỗ chúng em.", "We never forget our roots — the whole class thanks you for teaching us.", 2, "The right saying, said humbly, on behalf of everyone.", "Đúng câu, nói khiêm tốn, thay mặt cả lớp."),
    opt("Dạ thôi, em ngại lắm.", "Oh no, I'm too shy.", 0, "Modest, but you missed a chance to honour the teacher.", "Khiêm tốn, nhưng bỏ lỡ dịp tri ân thầy."),
    opt("Ăn cháo đá bát, thầy ạ!", "Eat the porridge, kick the bowl, teacher!", -2, "Wrong saying — it calls someone ungrateful. A real faux pas!", "Sai câu — câu này chê người vô ơn. Một lỗi rất lớn!")]))



# ============================================================== placement test (4 per level)
def M(vi, options, answer=0, sp="lan"): return {"kind": "meaning", "data": {"vi": vi, "options": options, "answer": answer, "speaker": sp}}
def PV(en, options, answer=0, sp="lan"): return {"kind": "pick_vi", "data": {"en": en, "options": options, "answer": answer, "speaker": sp}}
def LI(options, answer=0, sp="lan"): return {"kind": "listen", "data": {"options": options, "answer": answer, "speaker": sp}}
def CO(vi, sp, q_en, q_vi, options, answer=0):
    return {"kind": "comprehension", "data": {"vi": vi, "speaker": sp, "q_en": q_en, "q_vi": q_vi, "options": [{"en": a, "vi": b} for a, b in options], "answer": answer}}

PLACEMENT = {
 "A1": [M(R("Cảm ơn.", "Cảm ơn.", "Cám ơn."), ["Thank you.", "Hello.", "Sorry."]),
        LI(["Tạm biệt.", "Xin chào.", "Xin lỗi."], 0, "minh"),
        PV("How much is it?", ["Bao nhiêu tiền?", R("Bạn tên gì?", "Bạn tên chi?", "Bạn tên gì?"), "Bạn khỏe không?"]),
        M("Tôi là sinh viên.", ["I'm a student.", "I'm a teacher.", "I'm tired."], 0, "nam")],
 "A2": [LI([RE_TRAI, R("Đi thẳng rồi rẽ phải.", "Đi thẳng rồi quẹo phải.", "Đi thẳng rồi quẹo phải."), "Có xa không?"], 0, "minh"),
        M("Hôm nay trời nóng quá!", ["It's so hot today!", "It's raining today.", "Today is Monday."]),
        PV("I have a headache.", ["Tôi bị đau đầu.", "Tôi bị sốt.", "Tôi đói bụng."]),
        CO(R("Em ơi, tính tiền! Hôm nay để anh mời nhé.", "Em ơi, tính tiền! Hôm nay để anh mời nghe.", "Em ơi, tính tiền! Hôm nay để anh mời nha."), "minh",
           "What is the man doing?", "Người đàn ông đang làm gì?",
           [("Asking for the bill and treating his friends", "Gọi tính tiền và mời bạn bè"), ("Ordering more food", "Gọi thêm món"), ("Complaining about the food", "Phàn nàn về đồ ăn")])],
 "B1": [M("Mình vừa mới về tối qua.", ["I only got back last night.", "I'm leaving tonight.", "I'll come back tomorrow night."], 0, "mai"),
        CO("Tiền nhà mỗi tháng là sáu triệu, chưa bao gồm điện nước. Đặt cọc hai tháng.", "lan",
           "What is NOT included in the rent?", "Tiền nhà CHƯA bao gồm gì?",
           [("Electricity and water", "Tiền điện nước"), ("The deposit", "Tiền đặt cọc"), ("Nothing — everything is included", "Không — đã bao gồm hết")]),
        PV("Sorry, I'm busy that day — let's do it next time.", [R("Tiếc quá, hôm đó mình bận mất rồi. Để lần sau nhé.", "Tiếc quá, hôm đó mình bận mất rồi. Để lần sau nghe.", "Tiếc quá, hôm đó mình bận mất rồi. Để lần sau nha."), "Hôm đó mình rảnh, đi luôn nhé.", "Mình không thích đi đâu."], 0, "mai"),
        LI(["Hôm qua tôi đã gọi cho chị.", "Ngày mai tôi sẽ gọi lại cho chị.", "Tôi đang gọi cho chị."], 0, "lan")],
 "B2": [M("Ý anh cũng hay, nhưng em thấy còn một vấn đề.", ["Your idea is good, but I see one remaining problem.", "I completely agree with you.", "I don't understand your idea."], 0, "lan"),
        CO("Dự án đang chậm khoảng hai tuần do thiếu người, nên em đề xuất tuyển thêm một bạn.", "minh",
           "Why is the project late?", "Vì sao dự án bị chậm?",
           [("Not enough staff", "Thiếu người"), ("The budget was cut", "Bị cắt ngân sách"), ("The client changed their mind", "Khách hàng đổi ý")]),
        PV("If we buy in bulk, can you give us a discount?", ["Nếu lấy số lượng lớn thì có bớt không?", "Nếu bớt thì chúng tôi mới lấy.", "Số lượng lớn quá, bớt đi."], 0, "minh"),
        M("Xin chia buồn cùng gia đình.", ["My condolences to your family.", "Congratulations to your family.", "Say hello to your family."], 0, "ong-hung")],
 "C1": [M("Nước đến chân mới nhảy.", ["Leaving things until the last minute", "Being afraid of water", "Jumping for joy"], 0, "ba-hoa"),
        CO("Dạ, em hiểu ý anh, nhưng nếu mình thử hướng khác thì sao ạ?", "lan",
           "What is the speaker doing?", "Người nói đang làm gì?",
           [("Politely suggesting another approach", "Khéo léo gợi ý một hướng khác"), ("Agreeing completely", "Hoàn toàn đồng ý"), ("Refusing to work", "Từ chối làm việc")]),
        PV("He has passed away. (said gently)", ["Ông ấy đã đi xa rồi.", "Ông ấy đã đi du lịch rồi.", "Ông ấy đi ra ngoài rồi."], 0, "ba-hoa"),
        M("Răng rứa?", ["Why is that? (Central dialect)", "Where are you going?", "How much is it?"], 0, "minh")],
 "C2": [M("Bầu ơi thương lấy bí cùng, tuy rằng khác giống nhưng chung một giàn.", ["People of one land should care for each other.", "Gourds grow better than squash.", "Never share your garden."], 0, "ong-hung"),
        CO("Thôi, nhà em cũng có việc, em xin phép về trước ạ.", "lan",
           "What does she really mean?", "Thực ra cô ấy muốn nói gì?",
           [("She politely wants to leave", "Cô ấy khéo léo xin phép ra về"), ("There is a problem at her house", "Nhà cô ấy có chuyện"), ("She invites everyone to her house", "Cô ấy mời mọi người về nhà")]),
        PV("Without a teacher, you'd never make it.", ["Không thầy đố mày làm nên.", "Thầy không đố được mày.", "Không có thầy thì đố vui."], 0, "ong-hung"),
        M("Nói gần nói xa chẳng qua nói thật.", ["Better to just tell the truth.", "Talk to people near and far.", "The truth is far away."], 0, "ba-hoa")],
}

# ============================================================== more lessons, one file per level
# content/source/lessons/<level>.py adds to LESSONS (each spec carries its own quiz, card and role-play) and lists its
# units in UNITS_MORE; a unit whose code already exists in meta.json gets the new lessons appended to it.
def QZ(q_en, q_vi, options, answer, explain_en, explain_vi):
    return {"q_en": q_en, "q_vi": q_vi, "options": [{"en": a, "vi": b} for a, b in options], "answer": answer, "explain_en": explain_en, "explain_vi": explain_vi}


def CARD(emoji, title_en, title_vi, body_en, body_vi, stamp):
    return {"emoji": emoji, "title_en": title_en, "title_vi": title_vi, "body_en": body_en, "body_vi": body_vi, "stamp": stamp}


UNITS_MORE = []
STARTER = {}
import glob as _glob
for _f in sorted(_glob.glob(os.path.join(ROOT, "content/source/lessons", "*.py"))):
    exec(compile(open(_f, encoding="utf-8").read(), _f, "exec"))
_by_code = {u["code"]: u for u in meta["units"]}
for _u in UNITS_MORE:
    if _u["code"] in _by_code:
        _by_code[_u["code"]]["lessons"] += _u["lessons"]
    else:
        meta["units"].append(_u)
        _by_code[_u["code"]] = _u
_order = {lv: i for i, lv in enumerate(["A0", "A1", "A2", "B1", "B2", "C1", "C2"])}
meta["units"].sort(key=lambda u: (_order[u["level"]], int(u["code"].split("-")[1])))


def culture_for(key, spec):
    if "card" in spec:
        return {"quiz": spec["quiz"], "card": spec["card"], "roleplay": None}
    return culture[key]


# ============================================================== build exercises
def other(items, i, k, rnd):
    idx = [j for j in range(len(items)) if j != i]
    rnd.shuffle(idx)
    return idx[:k]


# How much each lesson's wording follows the learner's region (see scripts/dialects.py).
REGION_MODE = {
    # fixed sayings, poems, wordplay and lessons about one particular dialect: words stay exactly as written
    **{k: "fixed" for k in ["idioms", "proverbs", "cadao", "kieu", "noilai", "hanviet", "centralvoice",
                            "mekongvoice", "nghetinh", "slang", "untranslatable"]},
    # formal speech is much the same everywhere: only "vâng" becomes "dạ"
    **{k: "formal" for k in ["paperwork", "news", "presentation", "debate", "emcee", "weddingspeech", "condolences",
                             "legend", "meeting", "negotiate", "deal", "interview", "progress", "feedbackup"]},
}


def regional(value, mode):
    """A Vietnamese line for each region: keeps any region text the lesson gives, fills the rest in from the North."""
    n = north(value)
    have = value if isinstance(value, dict) else {}
    c = have.get("central") if have.get("central") and have.get("central") != n else to_region(n, "central", mode)
    s = have.get("south") if have.get("south") and have.get("south") != n else to_region(n, "south", mode)
    return R(n, c, s)


def regionalize(e, mode):
    """Gives every spoken line of an exercise its Central and Southern wording."""
    d = e["data"]
    k = e["kind"]
    if k in ("learn", "meaning", "speak", "build") or (k == "comprehension" and d.get("vi")):
        d["vi"] = regional(d["vi"], mode)
    if k in ("pick_vi", "listen"):
        d["options"] = [regional(o, mode) for o in d["options"]]
    if k == "build":
        target = {r: set(w.strip(".,!?…;:\"“”").lower() for w in rtext(d["vi"], r).split()) for r in ("north", "central", "south")}
        extra = []
        for w in d.get("extra", []):
            rw = regional(w, mode)
            # a wrong word must never be one of the right ones in any region
            if any(rtext(rw, r).lower() in target[r] for r in target):
                rw = north(w) if not any(north(w).lower() in target[r] for r in target) else w
            extra.append(rw)
        d["extra"] = extra
    if k == "dialogue":
        for line in d["lines"]:
            line["vi"] = regional(line["vi"], mode)
    if k == "roleplay":
        for t in d["turns"]:
            t["npc"]["vi"] = regional(t["npc"]["vi"], mode)
            for o in t["options"]:
                o["vi"] = regional(o["vi"], mode)


def rtext(v, region):
    return v if isinstance(v, str) else (v.get(region) or v["north"])


def build_lesson(key, spec, header):
    if spec.get("custom"):  # Starter lessons are written out exercise by exercise (content/source/lessons/a0.py)
        ex = json.loads(json.dumps(STARTER[key]["exercises"]))
        c = culture_for(key, spec)
        ex.append({"kind": "culture_quiz", "data": {**c["quiz"], "part": 5}})
        return {**header, "xp": spec["xp"], "exercises": ex, "card": c["card"]}
    rnd = random.Random("banhmiyap:" + key)
    ph = spec["phrases"]
    ex = []

    def add(kind, part, **data):
        data["part"] = part
        ex.append({"kind": kind, "data": data})

    # Part 1 — words & phrases, with a quick check after every two
    for i, p in enumerate(ph):
        d = {"vi": p["vi"], "en": p["en"], "speaker": p["speaker"]}
        if p["note_en"]:
            d["note_en"], d["note_vi"] = p["note_en"], p["note_vi"]
        if p.get("lit"):
            d["lit"] = p["lit"]
        add("learn", 1, **d)
        if i % 2 == 1:
            if (i // 2) % 2 == 0:
                opts = [p["en"]] + [ph[j]["en"] for j in other(ph, i, 2, rnd)]
                order = list(range(3)); rnd.shuffle(order)
                add("meaning", 1, vi=p["vi"], speaker=p["speaker"], options=[opts[o] for o in order], answer=order.index(0))
            else:
                prev = ph[i - 1]
                opts = [prev["vi"]] + [ph[j]["vi"] for j in other(ph, i - 1, 2, rnd)]
                order = list(range(3)); rnd.shuffle(order)
                add("listen", 1, speaker=prev["speaker"], options=[opts[o] for o in order], answer=order.index(0))

    # Part 2 — model dialogue + comprehension
    title_en, title_vi, lines = spec["dialogue"]
    add("dialogue", 2, title_en=title_en, title_vi=title_vi, lines=[{"speaker": s, "vi": v, "en": e} for s, v, e in lines])
    for q in spec["comp"]:
        order = list(range(len(q["options"]))); rnd.shuffle(order)
        add("comprehension", 2, q_en=q["q_en"], q_vi=q["q_vi"], options=[q["options"][o] for o in order], answer=order.index(q["answer"]))

    # Part 3 — speaking (listen, repeat, record yourself)
    for i in spec["speak"]:
        p = ph[i]
        add("speak", 3, vi=p["vi"], en=p["en"], speaker=p["speaker"])

    # Part 4 — practice
    sayings = {north(p["vi"]): p for p in ph if p.get("lit")}
    for en, vi, extra, sp in spec["builds"]:
        p = sayings.get(north(vi))
        if p:  # an idiom: show what it really means and the word-for-word reading
            add("build", 4, en=p["en"], lit=p["lit"], vi=vi, extra=extra, speaker=sp)
        else:
            add("build", 4, en=en, vi=vi, extra=extra, speaker=sp)
    picks = [i for i in range(len(ph)) if i not in spec["speak"]][:3] or [0, 1, 2]
    for i in picks:
        p = ph[i]
        opts = [p["vi"]] + [ph[j]["vi"] for j in other(ph, i, 2, rnd)]
        order = list(range(3)); rnd.shuffle(order)
        add("pick_vi", 4, en=p["en"], speaker=p["speaker"], options=[opts[o] for o in order], answer=order.index(0))
    dl = [l for l in lines if len(north(l[1])) < 70]
    for n, (s, v, e) in enumerate(dl[:3]):
        others = [l[1] for l in lines if l[1] != v]
        rnd.shuffle(others)
        opts = [v] + others[:2]
        order = list(range(3)); rnd.shuffle(order)
        add("listen", 4, speaker=s, options=[opts[o] for o in order], answer=order.index(0))

    # Part 5 — role-play & culture
    c = culture_for(key, spec)
    rp = spec.get("roleplay") or c.get("roleplay")
    if rp:
        add("roleplay", 5, **rp)
    add("culture_quiz", 5, **c["quiz"])
    mode = REGION_MODE.get(key, "casual")
    for e in ex:
        regionalize(e, mode)
    return {**header, "xp": spec["xp"], "exercises": ex, "card": c["card"]}


units = []
for u in meta["units"]:
    lessons = [build_lesson(l["key"], LESSONS[l["key"]], l) for l in u["lessons"]]
    units.append({**u, "lessons": lessons})

# About me (owner's text). Both files keep the same blocks, separated by blank lines, so the page can pair them.
about = {
    "emoji": "👋", "title_en": "Xin chào! I'm Haley", "title_vi": "Xin chào! Mình là Haley",
    "en": open(os.path.join(ROOT, "content/source/about.en.md"), encoding="utf-8").read().strip(),
    "vi": open(os.path.join(ROOT, "content/source/about.vi.md"), encoding="utf-8").read().strip(),
}
assert len(about["en"].split("\n\n")) == len(about["vi"].split("\n\n")), "about.en.md and about.vi.md need the same number of blocks"
out = {"characters": meta["characters"], "demo_lessons": meta["demo_lessons"], "units": units, "badges": meta["badges"], "placement": PLACEMENT, "about": about}
json.dump(out, open(os.path.join(ROOT, "content/course.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
n = sum(len(u["lessons"]) for u in units)
e = sum(len(l["exercises"]) for u in units for l in u["lessons"])
print(f"{n} lessons, {e} exercises ({e / n:.0f} per lesson)")
