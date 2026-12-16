"""Optional, deterministic selection of short user memories. Standard library, no API or raw archive."""
from threads import arrange
import re
from album import session_flags, PATTERNS

CONTROL = re.compile(r"[\x00-\x08\x0b-\x1f\u200b-\u200f\u202a-\u202e\ufeff]")
WORDS = re.compile(r'[A-Za-z]+|[\u3400-\u9fff]')
QUESTION = re.compile(r'为什么|怎么|如何|能不能|可不可以|有没有|到底|哪[个里]|什么|区别|[?？]|\b(?:can|could|what|why|how|which|where|when|should)\b', re.I)
INTENT = re.compile(r'我(?:想|要|正在|希望|打算|在|自己|计划)|请帮我|能不能|一起|能否|帮我|\bI (?:want|need|am|would|plan)|\blet.s|\bhelp me', re.I)
ENGLISH_TOPICS = [
 ('视频创作', r'video|subtitle|footage|thumbnail|film|podcast'),
 ('学习备考', r'study|exam|explain|lecture|homework|practice|learn'),
 ('界面设计', r'design|layout|font|color|prototype|typography'),
 ('编程调试', r'code|debug|error|deploy|app|build|programming'),
 ('写作表达', r'draft|write|writing|rewrite|essay|blog|novel'),
 ('数据分析', r'chart|statistics|analysis|spreadsheet|data'),
 ('语言学习', r'language|speak|spanish|german|french|vocabulary'),
 ('智能体', r'agent|workflow|automation|model')
]

def width(text):
    return sum(1 if ord(c) > 255 else .59 for c in text)

def sanitize(text):
    return CONTROL.sub('', text).strip()

def clip_width(text, limit=48):
    out = []
    used = 0.0
    for ch in text:
        w = 1.0 if ord(ch) > 255 else 0.59
        if used + w > limit - 1:
            return ''.join(out).rstrip() + '…'
        out.append(ch)
        used += w
    return ''.join(out)

def candidate(text, is_first=False):
    """Pick a concise display line. Never drop the user's real first prompt via a keyword blacklist."""
    text = sanitize(text)
    if not text:
        return None
    if is_first:
        flat = re.sub(r'\s+', ' ', text).strip()
        if width(flat) <= 49 and '\n' not in text:
            return flat
        parts = [p.strip() for p in re.split(r'(?<=[。！？?!])|\n+', text) if p.strip()]
        for part in parts:
            compact = re.sub(r'\s+', ' ', part).strip()
            if 2 <= width(compact) <= 49:
                return compact
        return clip_width(flat, 48)
    if len(text) > 440 or re.search(r'^(?:[>*-]|[0-9]+[、. ]|你是一个|role:)', text, re.I):
        return None
    if width(text) <= 49 and '\n' not in text and len(WORDS.findall(text)) >= 8:
        return text
    parts = re.split(r'(?<=[。！？?!])|\n+', text)
    parts = [p.strip() for p in parts if 9 <= width(p.strip()) <= 48 and len(WORDS.findall(p)) >= 6]
    if not parts:
        return None
    return max(parts, key=lambda p: (int(bool(INTENT.search(p))) + int(bool(QUESTION.search(p))), -abs(width(p) - 30)))

def make_chapters(facts, records):
    """Keep the real first line, short echoes, compact project summaries and feedback."""
    from feedback import aggregate
    first = None
    quotes = []
    titles = []
    rows = []
    seen = set()
    echoes = []
    phrase = next(iter(facts['phrases']), '')
    for i, (date, source, labels, raw) in enumerate(records):
        if not raw:
            continue
        message = sanitize(raw)
        if not message:
            continue
        if i == 0:
            first_text = candidate(message, is_first=True)
            if first_text:
                first = 0
                tags = tuple(tag for tag, rx in PATTERNS if rx.search(first_text)) or tuple(
                    tag for tag, pat in ENGLISH_TOPICS if re.search(r'\b(?:' + pat + r')\b', first_text, re.I))
                asks = bool(QUESTION.search(first_text))
                quotes.append(dict(date=date.date().isoformat(), agent=facts['agents'][source]['name'],
                                   excerpt=first_text, whole=first_text == message and len(raw) <= 440))
                titles.append(('关于' + tags[0] + '的' if tags else '这年的第一条') + ('提问。' if asks else '输入。'))
        if len(raw) > 440:
            continue
        if not re.search(r'[“”「」『』"]|台词|转述|翻译|引用|假设|举例|for example|translate', message, re.I):
            for q in re.findall(r'[^。！？!?\n]+[？?]', message):
                q = q.strip()
                if 7 <= len(q) <= 17 and q != phrase and q not in echoes and len(WORDS.findall(q)) >= 3:
                    echoes.append(q)
        text = candidate(message, is_first=False)
        if not text or (phrase and text.strip('。!.！?？ ').lower() == phrase):
            continue
        signature = re.sub(r'\W', '', text.casefold())
        if not signature or signature in seen:
            continue
        seen.add(signature)
        tags = tuple(tag for tag, rx in PATTERNS if rx.search(text)) or tuple(
            tag for tag, pat in ENGLISH_TOPICS if re.search(r'\b(?:' + pat + r')\b', text, re.I))
        asks = bool(QUESTION.search(text))
        aim = bool(INTENT.search(text))
        rank = int(aim) * 3 + int(asks) * 2 + int(bool(tags)) * 2 + min(2, width(text) / 16)
        if len(WORDS.findall(text)) >= 5:
            rows.append(dict(day=date.date(), source=source, text=text, index=i, tags=tags, ask=asks,
                             intent=aim, score=rank))
    return quotes, dict(first=first, notebooks=arrange(rows, set()), synopses=titles,
                        echoes=echoes[-4:] if phrase and facts['phrases'][phrase] >= 3 else [],
                        feedback=aggregate(facts, records))

class Collector:
    """A transient tap on the existing engine. Keep text in memory only while building."""
    def __init__(self, album):
        self.album = album
        self.keep = {}
    def message(self, key, room, epoch, text):
        result = self.album.message(key, room, epoch, text)
        if result is None:
            # Keep up to 441 chars so long first prompts still retain their opening without storing huge dumps.
            self.keep[id(self.album.events[-1])] = text if len(text) <= 440 else text[:441]
        return result
    def finish(self, facts, return_records=False):
        excluded = set() if facts['includeBatches'] else session_flags(self.album.events)
        entries = [e for e in self.album.events if e[1:3] not in excluded]
        records = [(e[0], e[1], e[3], self.keep.get(id(e))) for e in entries]
        if len(records) != facts['count']:
            raise ValueError('统计与回忆的记录数不一致')
        result = make_chapters(facts, records)
        if return_records:
            rich = [(e[0], e[1], e[2], self.keep.get(id(e))) for e in entries]
            self.keep.clear()
            return (*result, rich)
        self.keep.clear()
        return result
