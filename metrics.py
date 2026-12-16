"""One label per accepted input. Metering is an independent, response-level ledger."""
import datetime as dt
import re
from collections import Counter, defaultdict


def model_name(value):
    """Only compact model IDs. Drop implicit routes, credentials, endpoints and local paths."""
    if not isinstance(value, str):
        return None
    name = value.strip()
    if not name or len(name)>56 or name.lower() in ('n/a','auto-select','not set'):
        return None
    if re.match(r'^(gpt|claude|gemini|kimi|deepseek|qwen|llama|grok|mistral|glm) ',name,re.I):
        name = re.sub(r' +','-',name)
    if not re.fullmatch(r'[a-zA-Z0-9][a-zA-Z0-9_.+-]{0,62}(?:/[a-zA-Z0-9][a-zA-Z0-9_.+-]{0,62})?', name):
        return None
    if re.search(r'(?i)(?:^|/|[-_.])(?:sk-|gh[pousr]_|eyJ|AIza|AKIA|xox.|hf_|bearer|api[-_]?key|secret|password|token[-_])|'
                 r'[a-z0-9]{22}|[0-9]{10}|[a-f0-9]{8}-[a-f0-9]{4}-|\.\.|\.(?:com|net|io|cn)\b', name):
        return None
    # Remove only explicit routing prefixes. Preserve version and reasoning variants.
    name = re.sub(r'^(?:kimi-code|openai|anthropic|google|deepseek|moonshot)/', '', name, flags=re.I)
    if '/' in name and name.split('/')[0].lower() in ('home','users','tmp','var','etc','private','data','root','volumes','documents'):
        return None
    if name.split('/')[-1].casefold() in ('auto', 'automatic', 'router', 'default', 'unknown',
            'none', 'null', 'n/a', 'unspecified', 'synthetic', 'auto-select', 'auto-mode',
            'agent-loop', 'codex-auto-review', 'daimon-kimi-code'):
        return None
    return name.casefold()


def bucket():
    return dict(input=0, output=0, cached=0, total=0)


def add(target, amounts):
    incoming, outgoing, cached = amounts
    target['input'] += incoming
    target['output'] += outgoing
    target['cached'] += cached
    target['total'] += incoming + outgoing


class Ledger:
    """Deduplicate before partitioning by date or model, including streaming corrections."""
    def __init__(self, timezone):
        self.timezone = timezone
        self.events = []
        self.index = {}

    def record(self, sid, epoch, amounts, identity, model):
        month = dt.datetime.fromtimestamp(epoch, self.timezone).month - 1
        event = (sid, month, model_name(model), amounts)
        if identity is not None:
            marker = sid, identity
            if marker in self.index:
                idx = self.index[marker]
                prior = self.events[idx]
                if sum(amounts[:2]) > sum(prior[3][:2]):
                    self.events[idx] = (sid, prior[1], event[2] or prior[2], amounts)
                return
            self.index[marker] = len(self.events)
        self.events.append(event)

    def summarize(self, entries, labels, rooms):
        counts = Counter()
        days = defaultdict(set)
        sessions = defaultdict(set)
        months = defaultdict(lambda: [0]*12)
        sources = defaultdict(Counter)
        missing = [0]*12
        for event in entries:
            moment, key, room = event[:3]
            label = labels.get(id(event))
            if not label:
                missing[moment.month-1] += 1
                continue
            counts[label] += 1
            days[label].add(moment.date())
            sessions[label].add((key, room))
            sources[label][key] += 1
            months[label][moment.month-1] += 1
        by_month = [bucket() for _ in range(12)]
        by_model = defaultdict(bucket)
        meters = defaultdict(bucket)
        unassigned = bucket()
        for sid, month, label, amounts in self.events:
            if sid not in rooms:
                continue
            add(meters[sid], amounts)
            add(by_month[month], amounts)
            add(by_model[label] if label else unassigned, amounts)
        # A tool continuation can use a different model. Credit its tokens, never invent a user turn.
        models = [
            dict(name=m, count=counts[m], days=len(days[m]), rooms=len(sessions[m]),
                 months=months[m], agents=dict(sources[m].most_common()), **by_model[m])
            for m in sorted(set(counts) | set(by_model), key=lambda m: (-counts[m], -len(days[m]), m))
        ]
        return meters, dict(models=models, unknownModels=missing, tokenMonths=by_month,
                            unknownModelTokens=unassigned)


def validate(f):
    """Old snapshots are still readable without synthesizing missing data."""
    if not any(k in f for k in ('models','unknownModels','tokenMonths','unknownModelTokens')):
        return
    models, missing, monthly = f['models'], f['unknownModels'], f['tokenMonths']
    def check(ok):
        if not ok:
            raise ValueError('模型或月度数据与全年合计不符')
    def series(items):
        check(len(items)==12 and all(type(n) is int and n>=0 for n in items))
    series(missing)
    check(len(monthly)==12 and len({m['name'] for m in models})==len(models))
    for m in models:
        series(m['months'])
        check(model_name(m['name'])==m['name'] and m['count']==sum(m['months'])==sum(m['agents'].values()))
        check(0<=m['days']<=min(m['count'],f['days']) and 0<=m['rooms']<=min(m['count'],f['rooms']))
        check(set(m['agents'])<=set(f['agents']) and all(type(n) is int and n>0 for n in m['agents'].values()))
    for key,a in f['agents'].items():
        check(sum(m['agents'].get(key,0) for m in models)<=a['count'])
        series(a['months'])
        check(sum(a['months'])==a['count'])
    for i in range(12):
        check(sum(m['months'][i] for m in models)+missing[i]==f['months'][i])
        check(sum(a['months'][i] for a in f['agents'].values())==f['months'][i])
    for rows in (monthly, models+[f['unknownModelTokens']]):
        for row in rows:
            check(all(type(row[k]) is int and row[k]>=0 for k in bucket()))
            check(row['cached']<=row['input'] and row['total']==row['input']+row['output'])
        for k in bucket():
            check(sum(row[k] for row in rows)==f['tokens'][k])
