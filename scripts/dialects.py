"""Regional wording for lesson lines.

Every lesson is written in Northern Vietnamese. A learner who picks the Central or Southern accent should also
learn the words people there use ("Đi mô rứa?" in Huế, "Đi đâu vậy?" in Sài Gòn), not only hear a Northern
sentence in a Central voice. make-course.py runs every spoken line through to_region() unless the lesson already
gives that region its own text (R(north, central, south)) or the lesson is one where the wording must stay as it is
(idioms, poems, lessons about one particular dialect).

Modes:
  "casual"  everyday speech: particles, question words and the everyday words that differ by region.
  "formal"  meetings, speeches, paperwork, news: only the polite "vâng" becomes "dạ".
  "fixed"   leave every word as written.
"""
import re
import unicodedata

W = r"[^\W\d_]"  # one letter, accents included


def _cap(src, repl):
    return repl[:1].upper() + repl[1:] if src[:1].isupper() else repl


def _words(text):
    return [(m.start(), m.end(), m.group(0)) for m in re.finditer(rf"{W}+", text)]


def _sub(text, phrase, repl, skip_before=(), skip_after=(), not_first=False, need_after=None):
    """Replace a whole word or phrase (case-insensitive), skipping it when the word right before or after is listed."""
    out, pos = [], 0
    pat = re.compile(rf"(?<!{W}){re.escape(phrase)}(?!{W})", re.I)
    for m in pat.finditer(text):
        before = re.findall(rf"{W}+", text[:m.start()])
        after = re.findall(rf"{W}+", text[m.end():])
        prev = before[-1].lower() if before else ""
        nxt = after[0].lower() if after else ""
        if prev in skip_before or nxt in skip_after:
            continue
        # A capital letter in the middle of a sentence is a name ("công ty Sao Mai"): leave it.
        head = text[:m.start()].rstrip(" \"“'(")
        if m.group(0)[:1].isupper() and head and not re.search(r"[.!?…:]$", head):
            continue
        if not_first and not text[:m.start()].strip(" \"“'(") :
            continue
        if not_first and re.search(r"[.!?…:]\s*$", text[:m.start()]):
            continue
        if need_after is not None and not re.match(need_after, text[m.end():]):
            continue
        out.append(text[pos:m.start()])
        out.append(_cap(m.group(0), repl))
        pos = m.end()
    out.append(text[pos:])
    return "".join(out)


FRUITS = ["xoài", "cam", "chuối", "táo", "dừa", "bưởi", "chanh", "ổi", "nho", "lê", "đào", "mận", "dưa", "mít", "sầu riêng",
          "thanh long", "chôm chôm", "măng cụt", "vải", "nhãn", "na", "đu đủ", "dứa", "cà chua", "ớt", "bơ"]
BOWL_FOODS = ["phở", "bún", "canh", "miến", "cháo", "hủ tiếu", "mì"]
NOT_THE = {"giới", "hệ", "kỷ", "kỉ", "mạnh", "chấp", "lực", "vận", "võ", "cờ", "gian", "thượng", "tục", "giá"}
BEFORE_THE = {"tư", "thay", "địa", "xu", "ưu", "tình", "trận", "cục", "quyền", "thời", "hình", "cường", "gia", "khí", "lợi"}
NOT_SAO_AFTER = {"chép", "lưu", "kê", "cho", "hoả", "hỏa", "kim", "mộc", "thuỷ", "thủy", "thổ", "băng", "biển", "y"}
NOT_SAO_BEFORE = {"ngôi", "bản", "vì", "dù", "ánh", "những", "các", "trăm", "bầu", "nhìn", "sao"}
NOT_QUA = {"kết", "hiệu", "hậu", "thành", "ngũ", "nhân"}
THINGS_AY = {"hồi", "lúc", "khi", "hôm", "ngày", "năm", "tháng", "tuần", "chỗ", "nơi", "cái", "việc", "chuyện", "người",
             "bài", "quán", "món", "câu", "chiếc", "con", "dạo", "thời", "đợt", "buổi", "lần", "nhà", "phòng", "trường"}


def _shared_words(t):
    """Everyday words that Central and Southern Vietnam both say differently from the North."""
    t = _sub(t, "hoa quả", "trái cây")
    for f in FRUITS:
        t = _sub(t, "quả " + f, "trái " + f)
    for food in BOWL_FOODS:
        t = _sub(t, "bát " + food, "tô " + food)
    t = _sub(t, "bát", "chén", skip_after={"ngát", "giác", "quái"})
    t = _sub(t, "cốc", "ly")
    t = _sub(t, "rẽ", "quẹo")
    t = _sub(t, "lợn", "heo")
    t = _sub(t, "ngô", "bắp", skip_before={"họ"})
    t = _sub(t, "thìa", "muỗng")
    t = _sub(t, "béo", "mập")
    t = _sub(t, "đắt", "mắc", skip_after={"đỏ", "giá", "hàng"})
    t = _sub(t, "mũ", "nón")
    t = _sub(t, "bị ốm", "bị bệnh")
    t = _sub(t, "ốm", "bệnh", skip_before={"gầy", "ốm"})
    t = _sub(t, "dạ vâng", "dạ")
    t = _sub(t, "vâng ạ", "dạ")
    t = _sub(t, "vâng", "dạ")
    t = _sub(t, "muộn", "trễ")
    t = _sub(t, "bẩn", "dơ")
    t = _sub(t, "tắc đường", "kẹt xe")
    t = _sub(t, "mì chính", "bột ngọt")
    t = _sub(t, "vừng", "mè")
    t = _sub(t, "bố", "ba", skip_after={"trí", "cáo", "thí", "cục"}, skip_before={"phân", "công", "tuyên", "ban"})
    return t


def to_central(text):
    t = unicodedata.normalize("NFC", text)
    t = _shared_words(t)
    t = _sub(t, "mẹ", "mạ")
    # question words and particles (longest first)
    for a, b in [("như thế nào", "ra răng"), ("thế nào", "răng"), ("làm sao", "làm răng"), ("tại sao", "tại răng"),
                 ("sao thế", "răng rứa"), ("sao vậy", "răng rứa"), ("không sao", "không răng"),
                 ("như thế này", "như ri"), ("thế này", "ri"), ("như vậy", "như rứa"), ("như thế", "như rứa"),
                 ("vậy thì", "rứa thì"), ("thế thì", "rứa thì"), ("vậy à", "rứa à"), ("thế à", "rứa à")]:
        t = _sub(t, a, b)
    t = _sub(t, "bao giờ", "khi mô", skip_before={"chưa", "không", "chẳng", "bất", "cứ"}, skip_after={"cũng", "hết"})
    t = _sub(t, "sao", "răng", skip_before=NOT_SAO_BEFORE, skip_after=NOT_SAO_AFTER)
    t = _sub(t, "thế", "rứa", skip_before=BEFORE_THE, skip_after=NOT_THE)
    t = _sub(t, "vậy", "rứa", skip_before={"tuy", "dù", "song"})
    t = _sub(t, "gì", "chi")
    t = _sub(t, "đâu", "mô")
    t = _sub(t, "này", "ni", not_first=True)
    t = _sub(t, "kia", "tê", skip_before={"hôm", "ngày", "năm"}, skip_after={"kìa"})
    t = _sub(t, "ấy", "nớ", not_first=True, skip_before={"ông", "bà", "cụ", "bác", "cô", "chú", "thầy"})
    t = _sub(t, "đấy", "đó")
    t = _sub(t, "nhé", "nghe")
    t = _sub(t, "nhỉ", "hỉ")
    return t


def to_south(text):
    t = unicodedata.normalize("NFC", text)
    t = _shared_words(t)
    t = _sub(t, "mẹ", "má")
    t = _sub(t, "cái ô", "cây dù")
    t = _sub(t, "ô tô", "xe hơi")
    t = _sub(t, "áo phông", "áo thun")
    t = _sub(t, "đĩa", "dĩa")
    t = _sub(t, "chăn", "mền", skip_after={"nuôi", "trâu", "bò", "dắt", "sóc"}, skip_before={"chăm"})
    t = _sub(t, "điều hoà", "máy lạnh")
    t = _sub(t, "điều hòa", "máy lạnh")
    t = _sub(t, "mang ô", "mang dù")
    for a, b in [("như thế nào", "ra sao"), ("thế nào", "sao"), ("sao thế", "sao vậy"), ("như thế này", "như vầy"),
                 ("thế này", "vầy"), ("như thế", "như vậy"), ("thế thì", "vậy thì"), ("thế à", "vậy hả")]:
        t = _sub(t, a, b)
    t = _sub(t, "bao giờ cũng", "lúc nào cũng")
    t = _sub(t, "bao giờ", "khi nào", skip_before={"chưa", "không", "chẳng", "bất", "cứ"}, skip_after={"hết"})
    t = _sub(t, "thế", "vậy", skip_before=BEFORE_THE, skip_after=NOT_THE)
    t = _sub(t, "đấy", "đó")
    t = _sub(t, "nhé", "nha")
    t = _sub(t, "nhỉ", "ha")
    t = _sub(t, "à", "hả", need_after=r"\s*[?]")
    for noun in THINGS_AY:
        t = _sub(t, noun + " ấy", noun + " đó")
    return t


def light(text):
    t = unicodedata.normalize("NFC", text)
    for a, b in [("dạ vâng", "dạ"), ("vâng ạ", "dạ"), ("vâng", "dạ")]:
        t = _sub(t, a, b)
    return t


def to_region(text, region, mode="casual"):
    if mode == "fixed" or region == "north":
        return text
    if mode == "formal":
        return light(text)
    return to_central(text) if region == "central" else to_south(text)
