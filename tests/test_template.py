"""Offline smoke tests. Use a temporary home and the included fictional records only."""
import base64
import json
import os
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest
import zipfile

ROOT = Path(__file__).resolve().parents[1]


class TemplateTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory(prefix='rewind tests ')
        self.addCleanup(tmp.cleanup)
        self.folder = Path(tmp.name)
        self.env = dict(os.environ, HOME=tmp.name, USERPROFILE=tmp.name,
                        APPDATA=str(self.folder / 'AppData'), PYTHONUTF8='1',
                        PYTHONPATH='', PYTHONNOUSERSITE='1')

    def command(self, script, *args):
        result = subprocess.run([sys.executable, '-B', ROOT / script, *args],
                                cwd=self.folder, capture_output=True, env=self.env)
        self.assertEqual(result.returncode, 0, result.stderr.decode('utf-8', 'replace'))
        return result.stdout

    def report(self, name, *args):
        self.command('rewind.py', *args, '--out', name)
        verified = json.loads(self.command('verify.py', name))
        self.assertTrue(verified['ok'])
        page = (self.folder / name).read_text(encoding='utf-8')
        data = json.loads(page.split('<script id="data" type="application/json">')[1].split('</script>')[0])
        return page, data

    def test_report_language(self):
        zh, first = self.report('zh.html', 'demo', '--year', '2025')
        en, second = self.report('en.html', 'demo', '--year', '2025', '--lang', 'en')
        self.assertIn('<html lang="zh-CN"', zh)
        self.assertIn('<html lang="en"', en)
        self.assertEqual(first, second)
        self.assertIn('id="language"', zh)
        self.assertNotIn('showEnglishReport', en)
        self.assertNotIn('location.reload()', en)
        self.assertIn('installLanguage();', en)
        self.assertEqual(zh.replace('<html lang="zh-CN"', '<html lang="en"'), en)
        self.assertIn('data-do="wake"', en)
        self.assertIn('function printPreview()', en)
        result = json.loads(self.command('run.py', '--demo', '--lang', 'en', '--out', str(self.folder/'english.html')))
        self.assertTrue(result['verified'])
        self.assertIn('<html lang="en"', Path(result['path']).read_text(encoding='utf-8'))

    def test_demo_and_statistics(self):
        _, full = self.report('demo.html', 'demo', '--year', '2026', '--memories')
        page, stats = self.report('stats.html', 'demo', '--year', '2026')
        self.assertTrue(full['facts']['demo'])
        self.assertEqual(stats['facts'], full['facts'])
        self.assertNotIn('memories', stats)
        for row in full['memories']:
            self.assertNotIn(row['excerpt'], page)
        songs = page.split('data:audio/mpeg;base64,')[1:]
        self.assertEqual(len(songs), 2)
        for item, name in zip(songs, ['return-light.mp3', 'newer-wave.mp3']):
            audio = base64.b64decode(item.split('"')[0], validate=True)
            self.assertEqual(audio, (ROOT / 'assets' / name).read_bytes())

    def test_portable_counts(self):
        _, data = self.report('portable.html', 'build', '--year', '2025',
                              '--jsonl', ROOT / 'references' / 'example.jsonl')
        facts = data['facts']
        self.assertEqual(facts['count'], 7)
        self.assertEqual(facts['count'], sum(facts['hours']))
        self.assertEqual(facts['count'], sum(facts['calendar']))
        self.assertEqual(facts['tokens']['total'], 410)
        self.assertEqual(facts['tokens']['cached'], 120)

    def test_whole_show(self):
        _, demo = self.report("full.html","demo","--memories","--profile","band","--year","2026")
        self.assertEqual(len(demo["story"]["tracks"]),13)
        self.assertEqual(len(demo["edition"]["notebooks"]),3)
        self.assertEqual(len(demo["edition"]["echoes"]),4)
        self.assertEqual(demo["feedback"]["totals"],{"praise":3,"criticism":3})
        self.assertEqual(len(demo["memories"]),1)
        self.assertEqual(len(demo["facts"]["agents"]),5)
        for k in ("phrase","agentstar","modelstar","tides","duet"):
            self.assertIn(k,demo["story"]["tracks"])
        _, solo = self.report("solo.html","demo","--memories","--profile","solo")
        self.assertEqual(len(solo["facts"]["agents"]),1)
        self.assertNotIn("duet",solo["story"]["tracks"])
        self.assertIn("peak",solo["story"]["tracks"])

    def test_feedback_and_agent_redaction(self):
        prompts=["帮我把简历里的公司经历改得更精炼，附带密码 sk-secret1234567890","你把这段简历改得特别好。",
                 "替我翻译“你改得很差”。","你把 token 统计写得很差！","Great job!",
                 "一般般","Nice work!","密码 hunter2 能用吗？","再来","再来","再来"]
        items=[dict(id=str(n),agent="Alto",session="set",timestamp="2024-02-29T12:%02d:00+00:00"%n,
                    text=txt,role="user") for n,txt in enumerate(prompts)]
        items.extend([items[2],items[3],dict(items[3],id="system",role="assistant"),
                      dict(items[3],id="job",automated=True)])
        self.rows("clean.jsonl",items)
        args=["build","--jsonl","clean.jsonl","--year","2024"]
        html,data=self.report("private.html",*args,"--memories")
        # No built-in conservative wordlist: normal words like 简历/公司/token are retained and first prompt is kept.
        self.assertEqual(data["edition"]["first"],0)
        self.assertIn("sk-secret1234567890",data["memories"][0]["excerpt"])
        self.assertEqual(data["feedback"]["totals"],dict(praise=3,criticism=1))
        self.assertEqual(data["facts"]["count"],len(prompts))
        self.assertEqual(len(data["facts"]["calendar"]),366)
        self.assertEqual(data["story"]["refs"]["phrase"],"再来")
        self.assertNotIn("modelstar",data["story"]["tracks"])
        self.assertNotIn("tokens",data["story"]["tracks"])
        for samples in data["feedback"]["samples"].values():
            self.assertTrue(all(any(q in s for s in prompts) for q in samples))

        # Agent reviews run.py output and patches severe secrets into summaries instead of hiding them.
        built=self.run_cli("--year","2024","--jsonl",str(self.folder/"clean.jsonl"),"--out",str(self.folder/"agent.html"))
        self.assertIn("sk-secret1234567890",built["review"]["first"])
        self.assertTrue(any("hunter2" in e for e in built["review"]["echoes"]))
        self.assertTrue(any("token" in c for c in built["review"]["criticism"]))
        patch_payload=json.dumps({
            "first":"你第一次请 Agent 帮你润色简历并处理一处敏感配置。",
            "echoes":{"0":"你问过一次登录凭据是否可用"},
            "criticism":{"0":"你对一次统计结果的写法不太满意"}
        },ensure_ascii=False)
        patched=self.run_cli("--patch",str(self.folder/"agent.html"),"--redact-json",patch_payload)
        self.assertTrue(patched["patched"])
        patched_html=(self.folder/"agent.html").read_text(encoding="utf-8")
        self.assertNotIn("sk-secret1234567890",patched_html)
        self.assertNotIn("hunter2",patched_html)
        patched_data=json.loads(patched_html.split('<script id="data" type="application/json">')[1].split('</script>')[0])
        self.assertTrue(patched_data["memories"][0]["summarized"])
        self.assertFalse(patched_data["memories"][0]["whole"])
        self.assertEqual(patched_data["memories"][0]["excerpt"],"你第一次请 Agent 帮你润色简历并处理一处敏感配置。")
        self.assertEqual(patched_data["edition"]["echoes"],["你问过一次登录凭据是否可用"])
        self.assertEqual(patched_data["feedback"]["samples"]["criticism"],["你对一次统计结果的写法不太满意"])
        self.assertEqual(patched_data["feedback"]["summarized"]["criticism"],[0])
        verified=json.loads(self.command("verify.py",str(self.folder/"agent.html")))
        self.assertTrue(verified["ok"])
        # Invalid patch leaves file untouched
        bad=self.run_cli("--patch",str(self.folder/"agent.html"),"--redact-json",'{"unknown":"x"}',expect_ok=False)
        self.assertEqual(bad["error"],"redact")
        self.assertEqual((self.folder/"agent.html").read_text(encoding="utf-8"),patched_html)

        stats_page,stats=self.report("stats.html",*args)
        self.assertEqual(stats["facts"],data["facts"])
        for key in ("memories","edition","feedback"):self.assertNotIn(key,stats)
        self.assertNotIn(prompts[1],stats_page)

    def rows(self,name,items):
        path=self.folder/name
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text("\n".join(json.dumps(row,ensure_ascii=False) for row in items),encoding="utf-8")

    def test_real_adapters_on_synthetic_home(self):
        ts="2025-03-08T12:09:10+00:00"
        def item(kind,**payload):return dict(type=kind,timestamp=ts,payload=payload)
        self.rows(".codex/sessions/2025/03/08/session.jsonl",[
            item("session_meta",id="s1",source="cli"),
            item("turn_context",turn_id="one",model="quill-v1"),
            item("event_msg",type="user_message",message="帮我整理这一页的图表。"),
            item("token_usage_record",turn_id="one",model="quill-v1",response_id="r",
                 usage=dict(input_tokens=56,cached_input_tokens=20,output_tokens=11))])
        self.rows(".codex/archived_sessions/automation.jsonl",[
            item("session_meta",id="auto",source="automation"),
            item("event_msg",type="user_message",message="EXCLUDE-ROBOT")])
        self.rows(".claude/projects/demo/session.jsonl",[
            dict(sessionId="s2",type="user",timestamp=ts,uuid="u",message=dict(role="user",content="帮我把笔记整理成大纲。")),
            dict(sessionId="s2",type="assistant",timestamp=ts,message=dict(id="reply",role="assistant",
                 model="quill-v2",usage=dict(input_tokens=49,output_tokens=9,cache_read_input_tokens=6)))])
        html,data=self.report("native.html","build","--sources","codex,claude","--memories","--year","2025")
        self.assertNotIn("EXCLUDE-ROBOT",html)
        self.assertEqual(set(data["facts"]["agents"]),{"codex","claude"})
        self.assertEqual(data["facts"]["count"],2)
        self.assertEqual(data["facts"]["tokens"]["total"],131)
        self.assertEqual(data["facts"]["tokens"]["cached"],26)
        self.assertEqual(len(data["facts"]["models"]),2)
        self.command("rewind.py","scan","--year","2025","--sources","codex,claude","--out","snapshot.json")
        _,again=self.report("again.html","render","--facts","snapshot.json","--memories")
        self.assertEqual(data["facts"],again["facts"])
        self.assertEqual(data["memories"],again["memories"])
        _,isolated=self.report("explicit.html","build","--year","2025","--jsonl",ROOT/"references"/"example.jsonl")
        self.assertEqual(isolated["facts"]["count"],7)
        self.assertNotIn("claude",isolated["facts"]["agents"])

    def test_user_export(self):
        now=1750971600
        mapping={"human":dict(children=["a"],message=dict(id="msg",author=dict(role="user"),create_time=now,
                            content=dict(parts=["我准备去拍星空，需要带什么？"]))),
                 "a":dict(children=[],message=dict(author=dict(role="assistant"),create_time=now+3,metadata=dict(model_slug="iris-3")))}
        (self.folder/"conversations.json").write_text(json.dumps([dict(id="c",mapping=mapping)]),encoding="utf-8")
        _,data=self.report("export.html","build","--year","2025","--chatgpt","conversations.json","--memories")
        self.assertEqual(list(data["facts"]["agents"]),["chatgpt"])
        self.assertEqual(data["facts"]["count"],1)
        self.assertEqual(data["facts"]["models"][0]["name"],"iris-3")

    def test_share_excludes_personal_files(self):
        (self.folder / 'annual.html').write_text('EXCLUDED-TEST-ONLY', encoding='utf-8')
        self.command('share.py', '--out', 'kit.zip')
        names = set(json.loads((ROOT / 'manifest.json').read_text(encoding='utf-8')))
        names.update(('manifest.json', 'wording.json'))
        with zipfile.ZipFile(self.folder / 'kit.zip') as archive:
            self.assertEqual(set(archive.namelist()), {'agent-rewind/' + name for name in names})
            self.assertIsNone(archive.testzip())

    def run_cli(self, *args, expect_ok=True):
        result = subprocess.run([sys.executable, '-B', ROOT / 'run.py', *args],
                                cwd=self.folder, capture_output=True, env=self.env)
        payload = json.loads(result.stdout.decode('utf-8'))
        if expect_ok:
            self.assertEqual(result.returncode, 0, result.stdout.decode('utf-8', 'replace'))
            self.assertTrue(payload['ok'])
            if payload.get('mode') != 'candidates':
                self.assertTrue(payload['verified'])
        else:
            self.assertEqual(result.returncode, 2)
            self.assertFalse(payload['ok'])
        return payload

    def test_run_demo_and_output_guards(self):
        res = self.run_cli('--demo', '--year', '2026')
        self.assertEqual(res['mode'], 'demo')
        self.assertEqual(res['chapters'], 17)
        self.assertEqual(res['sources'], 5)
        out = Path(res['path'])
        self.assertTrue(out.is_file())
        self.assertTrue(out.resolve().is_relative_to((self.folder / 'Agent Rewind').resolve()))
        verified = json.loads(self.command('verify.py', str(out)))
        self.assertTrue(verified['ok'] and verified['demo'])
        # Refuse existing path and in-repo path
        dup = self.run_cli('--demo', '--year', '2026', '--out', str(out), expect_ok=False)
        self.assertEqual(dup['error'], 'output')
        inside = self.run_cli('--demo', '--year', '2026', '--out', str(ROOT / 'bad.html'), expect_ok=False)
        self.assertEqual(inside['error'], 'output')
        ex = self.run_cli('--year', '2025', '--jsonl', str(ROOT / 'references' / 'example.jsonl'), expect_ok=False)
        self.assertEqual(ex['error'], 'example')

    def test_run_modes_and_isolation(self):
        # Empty home must return no_data and never fabricate demo output
        empty = self.run_cli('--year', '2025', expect_ok=False)
        self.assertEqual(empty['error'], 'no_data')
        self.assertFalse((self.folder / 'Agent Rewind').exists())

        ts1 = '2025-03-08T12:09:10+00:00'
        ts2 = '2025-03-09T12:10:10+00:00'
        def item(kind, ts, **payload): return dict(type=kind, timestamp=ts, payload=payload)
        self.rows('.codex/sessions/2025/03/08/session.jsonl', [
            item('session_meta', ts1, id='s1', source='cli', cwd='/tmp/demo/map-project'),
            item('turn_context', ts1, turn_id='t1', model='quill-v1'),
            item('event_msg', ts1, type='user_message', message='这个界面做得特别好，一眼就能看懂！'),
            item('token_usage_record', ts1, turn_id='t1', model='quill-v1', response_id='r1',
                 usage=dict(input_tokens=56, cached_input_tokens=20, output_tokens=11)),
            item('event_msg', ts2, type='user_message', message='这里的排版太丑了，请重新改一下。'),
        ])
        self.rows('.claude/projects/demo/session.jsonl', [
            dict(sessionId='s2', type='user', timestamp=ts1, uuid='u1',
                 message=dict(role='user', content='帮我整理一份年度项目方案。')),
            dict(sessionId='s2', type='assistant', timestamp=ts1,
                 message=dict(id='reply', role='assistant', model='quill-v2',
                              usage=dict(input_tokens=49, output_tokens=9, cache_read_input_tokens=6))),
        ])

        # Default mode: full report with raw excerpts, feedback totals & samples, plus review payload
        full = self.run_cli('--year', '2025', '--out', str(self.folder / 'full.html'))
        self.assertEqual(full['mode'], 'full')
        self.assertEqual(set(full['agents']), {'Codex', 'Claude Code'})
        self.assertIn('review', full)
        self.assertIn('一眼就能看懂', full['review']['first'])
        full_html = (self.folder / 'full.html').read_text(encoding='utf-8')
        full_data = json.loads(full_html.split('<script id="data" type="application/json">')[1].split('</script>')[0])
        self.assertEqual(full_data['feedback']['totals'], {'praise': 1, 'criticism': 1})
        self.assertTrue(full_data['feedback']['samples']['praise'])
        self.assertTrue(full_data['feedback']['samples']['criticism'])
        self.assertEqual(len(full_data['memories']), 1)
        self.assertIn('一眼就能看懂', full_html)
        self.assertIn('排版太丑了', full_html)

        # Explicit --memories remains compatible with default full mode
        mem = self.run_cli('--year', '2025', '--memories', '--out', str(self.folder / 'mem.html'))
        self.assertEqual(mem['mode'], 'full')
        mem_html = (self.folder / 'mem.html').read_text(encoding='utf-8')
        self.assertIn('一眼就能看懂', mem_html)

        # Stats mode: no edition, memories, or feedback
        stats = self.run_cli('--year', '2025', '--stats', '--out', str(self.folder / 'stats.html'))
        self.assertEqual(stats['mode'], 'stats')
        stats_html = (self.folder / 'stats.html').read_text(encoding='utf-8')
        stats_data = json.loads(stats_html.split('<script id="data" type="application/json">')[1].split('</script>')[0])
        for key in ('memories', 'edition', 'feedback'):
            self.assertNotIn(key, stats_data)
        self.assertNotIn('一眼就能看懂', stats_html)

        # Scoped --sources codex must not read claude
        scoped = self.run_cli('--year', '2025', '--sources', 'codex', '--out', str(self.folder / 'codex.html'))
        self.assertEqual(scoped['sources'], 1)
        self.assertEqual(scoped['agents'], ['Codex'])

        # Custom JSONL reports display name, not internal local1 key
        self.rows('custom.jsonl', [
            dict(id='1', agent='Alto', session='s1', timestamp='2024-06-01T10:00:00+00:00',
                 text='帮我检查一下脚本。', role='user')
        ])
        custom = self.run_cli('--year', '2024', '--jsonl', str(self.folder / 'custom.jsonl'),
                              '--out', str(self.folder / 'custom.html'))
        self.assertEqual(custom['agents'], ['Alto'])

    def test_zstd_pure_python_and_llm_feedback(self):
        # Real level-6 zstd frame containing a Codex session with colloquial praise/criticism missed by regex.
        zst_b64 = (
            'KLUv/WTxAo0OAKaXW0Agi7gNGHFldwCEAGSbDvZQ/voGu9B4JtrFyaoy725vc2C1YPPf70jsr3R3189MCAODEIDF'
            '+uhUfaFKVwAIK+BWRQBJAE0AFEsz5UC2YbLsdhVXeJJxgrjFDHVFDasYCMxKeUnpIOVlqS5ZCbCqSUVOLJa0LMUy'
            'frrlSD1ELD+dXN0wfhypK76FyDETHQanCpPeqNgXSrzBhAYhhRamvvHZGgrb8+2OkI7U9RcM46fzPu4umM7MvYGv'
            'ALBMsr1gXqs0ZwSfuZpN7nZZ4nmRQL2WUulrAZ3ltpjp7mOuWvw3Ug/ardnf2U3uC9SNRkS04ZpQ2IGgKT57gUd3'
            'IKE1cHrGhFPEBbcA6iEYGgS3KSQcgU6d0kiGxo5A4qCO/iHxiAseEs+LG40IxwP9ccBQ6PFpDQydQRSCH11EscGP'
            'binY4NEiDHpiFH4k/nG4hal3SiMSoxDEozkqaI+ELS3PUsldldXUfkCGSSsAdUU8cyUgUKJxyqwDGRJOaEMKpFuV'
            'DstCILnUpOvTZc4RtNeGG2J7s8YCdAxCNBFepxgDuFVj03Yz0/Jo6dAFsJdObjEj08kFW5KWsA3vpMiBvzBUIpiM'
            'Mfr0mxma/RptDFiUDOfzs8Q='
        )
        zst_path = self.folder / '.codex/sessions/2025/04/12/session.jsonl.zst'
        zst_path.parent.mkdir(parents=True, exist_ok=True)
        zst_path.write_bytes(base64.b64decode(zst_b64))

        # Force pure-Python fallback (disable C zstandard, ctypes libzstd, zstd CLI, and Node zstd).
        probe = (
            'import builtins, sys; '
            'real_import = builtins.__import__; '
            'builtins.__import__ = lambda name, *a, **kw: (_ for _ in ()).throw(ImportError(name)) '
            'if name in ("compression", "compression.zstd", "zstandard", "pyzstd") else real_import(name, *a, **kw); '
            'sys.path.insert(0, sys.argv[1]); '
            'import zst; zst._LIBZSTD = None; zst._find_zstd_cli = lambda: None; zst._NODE_ZSTD_BIN = None; '
            'import run; sys.argv = ["run.py"] + sys.argv[2:]; raise SystemExit(run.main())'
        )
        bare_env = dict(self.env, PATH='')
        out_html = self.folder / 'zst_codex.html'
        res = subprocess.run([sys.executable, '-B', '-c', probe, str(ROOT), '--year', '2025', '--sources', 'codex',
                              '--out', str(out_html)], cwd=self.folder, capture_output=True, env=bare_env)
        self.assertEqual(res.returncode, 0, res.stdout.decode('utf-8', 'replace') + res.stderr.decode('utf-8', 'replace'))
        meta = json.loads(res.stdout.decode('utf-8'))
        self.assertTrue(meta['ok'] and meta['verified'])
        self.assertEqual(meta['agents'], ['Codex'])
        self.assertEqual(meta['inputs'], 3)
        self.assertEqual(meta['warnings'], {})
        # Regex catches colloquial praise (<3) and misses criticism -> needs_llm.feedback AND single-pass llm_context are returned
        self.assertIn('needs_llm', meta)
        self.assertEqual(meta['needs_llm']['feedback']['praise_samples'], 1)
        self.assertEqual(meta['needs_llm']['feedback']['criticism_samples'], 0)
        self.assertIn('llm_context', meta)
        inline_joined = '\n'.join(meta['llm_context']['candidates'])
        self.assertIn('救大命了，这版终于对味了', inline_joined)
        self.assertIn('越改越乱了，回到上一版吧', inline_joined)

        # Agent fetches compact candidates without touching disk
        cand_res = subprocess.run([sys.executable, '-B', '-c', probe, str(ROOT), '--candidates', '--year', '2025',
                                   '--sources', 'codex'], cwd=self.folder, capture_output=True, env=bare_env)
        self.assertEqual(cand_res.returncode, 0, cand_res.stdout.decode('utf-8', 'replace'))
        cand = json.loads(cand_res.stdout.decode('utf-8'))
        self.assertTrue(cand['ok'] and cand['mode'] == 'candidates')
        joined = '\n'.join(cand['candidates'])
        self.assertIn('救大命了，这版终于对味了', joined)
        self.assertIn('越改越乱了，回到上一版吧', joined)

        # Agent patches LLM-discovered verbatim feedback + project summary into the HTML
        patch_json = json.dumps({
            'feedback': {
                'labels': {next(x[1:].split()[0] for x in meta['llm_context']['candidates'] if '越改越乱' in x): 'criticism'},
                'praise': ['救大命了，这版终于对味了！'],
                'criticism': ['越改越乱了，回到上一版吧。'],
            },
            'notebooks': [
                {'tab': '图表', 'title': '日志统计图表', 'summary': '一起核对压缩日志统计，并调整图表配色。', 'glyph': 'check'}
            ],
        }, ensure_ascii=False)
        patched = self.run_cli('--patch', str(out_html), '--patch-json', patch_json)
        self.assertTrue(patched['patched'] and patched['verified'])
        self.assertEqual(patched['chapters'], meta['chapters'] + 1)
        self.assertEqual(patched['review']['praise'], ['救大命了，这版终于对味了！'])
        self.assertEqual(patched['review']['criticism'], ['越改越乱了，回到上一版吧。'])
        html_text = out_html.read_text(encoding='utf-8')
        data = json.loads(html_text.split('<script id="data" type="application/json">')[1].split('</script>')[0])
        self.assertNotIn('summarized', data['feedback'])
        self.assertEqual(data['edition']['notebooks'][0]['title'], '日志统计图表')

    def test_dynamic_catchphrase_topics_and_llm_echoes_notebooks(self):
        # Non-whitelist catchphrase ("再来一版") wins; slash commands and pure digits are ignored;
        # new 生活规划 topic matches; echoes starts at 0 and can be populated from 0 via --patch.
        rows = [
            dict(id='1', agent='Codex', session='s1', timestamp='2025-02-01T10:00:00+00:00',
                 project='/Users/alice/private-work/travel-planner', text='帮我做一份周末旅行攻略和食谱清单。', role='user'),
            dict(id='2', agent='Codex', session='s1', timestamp='2025-02-02T10:00:00+00:00',
                 project='/Users/alice/private-work/travel-planner', text='顺便再安排一下这周的健身计划。', role='user'),
            dict(id='3', agent='Codex', session='s1', timestamp='2025-02-03T10:00:00+00:00',
                 project='/Users/alice/private-work/travel-planner', text='这版节奏刚刚好，先这样定稿。', role='user'),
        ]
        # 5x slash command & 5x bare digit (must NOT win catchphrase)
        for i in range(5):
            rows.append(dict(id=f'cmd{i}', agent='Codex', session='s2', timestamp=f'2025-02-04T10:0{i}:00+00:00',
                             text='/compact', role='user'))
            rows.append(dict(id=f'num{i}', agent='Codex', session='s2', timestamp=f'2025-02-04T10:1{i}:00+00:00',
                             text='1', role='user'))
        # 4x custom catchphrase outside old 22-word whitelist + 2x runner-up
        for i in range(4):
            rows.append(dict(id=f'cp{i}', agent='Codex', session='s3', timestamp=f'2025-02-05T10:0{i}:00+00:00',
                             text='再来一版！', role='user'))
        for i in range(2):
            rows.append(dict(id=f'ru{i}', agent='Codex', session='s3', timestamp=f'2025-02-05T10:1{i}:00+00:00',
                             text='冲', role='user'))
        self.rows('dyn.jsonl', rows)

        out = self.folder / 'dyn.html'
        meta = self.run_cli('--year', '2025', '--jsonl', str(self.folder / 'dyn.jsonl'), '--out', str(out))
        self.assertEqual(meta['mode'], 'full')
        html = out.read_text(encoding='utf-8')
        data = json.loads(html.split('<script id="data" type="application/json">')[1].split('</script>')[0])
        self.assertEqual(data['story']['refs']['phrase'], '再来一版')
        self.assertEqual(data['story']['refs']['times'], 4)
        self.assertIn('冲', data['facts']['phrases'])
        self.assertNotIn('/compact', data['facts']['phrases'])
        self.assertNotIn('1', data['facts']['phrases'])
        self.assertIn('生活规划', data['facts']['topics'])
        # Regex found 0 echoes & <3 notebooks -> needs_llm signals both
        self.assertIn('notebooks', meta['needs_llm'])
        self.assertIn('echoes', meta['needs_llm'])
        self.assertEqual(meta['needs_llm']['echoes']['found'], 0)

        # --candidates returns workspace basenames only (no full path) + short_lines
        cand = self.run_cli('--candidates', '--year', '2025', '--jsonl', str(self.folder / 'dyn.jsonl'))
        self.assertEqual(cand['workspaces'][0]['folder'], 'travel-planner')
        self.assertNotIn('/Users/alice', json.dumps(cand, ensure_ascii=False))
        self.assertTrue(any('先这样定稿' in s for s in cand['short_lines']))

        # --patch populates echoes from 0 and refines notebooks cleanly
        patch = json.dumps({
            'echoes': ['这版节奏刚刚好，先这样定稿', '周末旅行攻略和食谱清单'],
            'notebooks': [{'tab': '旅行', 'title': '旅行与健身规划', 'summary': '一起整理了周末出行攻略、食谱与健身计划。', 'glyph': 'check'}],
        }, ensure_ascii=False)
        patched = self.run_cli('--patch', str(out), '--patch-json', patch)
        self.assertTrue(patched['patched'] and patched['verified'])
        self.assertEqual(patched['review']['echoes'], ['这版节奏刚刚好，先这样定稿', '周末旅行攻略和食谱清单'])

    def test_cursor_sql_filter_and_mtime_skip(self):
        import sqlite3
        db = self.folder / 'Library/Application Support/Cursor/User/globalStorage/state.vscdb'
        if sys.platform == 'win32':
            db = self.folder / 'AppData/Cursor/User/globalStorage/state.vscdb'
        elif sys.platform.startswith('linux'):
            db = self.folder / '.config/Cursor/User/globalStorage/state.vscdb'
        db.parent.mkdir(parents=True, exist_ok=True)
        conn = sqlite3.connect(db)
        conn.execute('CREATE TABLE cursorDiskKV (key TEXT PRIMARY KEY, value TEXT)')
        conn.execute('INSERT INTO cursorDiskKV VALUES (?, ?)', (
            'bubbleId:room1:u1',
            json.dumps({'type': 1, 'createdAt': '2025-07-01T10:00:00Z', 'text': '帮我优化 SQLite 查询速度', 'bubbleId': 'u1', 'modelInfo': {'modelName': 'gpt-5.4'}})
        ))
        conn.execute('INSERT INTO cursorDiskKV VALUES (?, ?)', (
            'bubbleId:room1:a1',
            json.dumps({'type': 2, 'createdAt': '2025-07-01T10:00:05Z', 'text': 'X' * 50000, 'bubbleId': 'a1'})
        ))
        conn.commit()
        conn.close()
        out = self.folder / 'cursor.html'
        meta = self.run_cli('--year', '2025', '--sources', 'cursor', '--out', str(out))
        self.assertEqual(meta['inputs'], 1)
        self.assertEqual(meta['agents'], ['Cursor'])

        # Backdated 2024 Codex file is skipped when scanning 2026 via mtime pre-filter
        old_file = self.folder / '.codex/sessions/2024/06/01/old.jsonl'
        old_file.parent.mkdir(parents=True, exist_ok=True)
        old_file.write_text(json.dumps({'type': 'event_msg', 'timestamp': '2024-06-01T10:00:00Z',
                                        'payload': {'type': 'user_message', 'message': '旧记录'}}) + '\n', encoding='utf-8')
        os.utime(old_file, (1717236000, 1717236000))
        empty = self.run_cli('--year', '2026', '--sources', 'codex', expect_ok=False)
        self.assertEqual(empty['error'], 'no_data')
        hit = self.run_cli('--year', '2024', '--sources', 'codex', '--out', str(self.folder / 'old2024.html'))
        self.assertEqual(hit['inputs'], 1)

        # User text quoting JSON keywords like "type":"reasoning" or "role":"assistant" is never skipped
        self.rows('.codex/sessions/2025/08/01/quoted.jsonl', [
            {'type': 'session_meta', 'timestamp': '2025-08-01T10:00:00Z', 'payload': {'id': 'q1', 'source': 'cli'}},
            {'type': 'response_item', 'timestamp': '2025-08-01T10:00:01Z',
             'payload': {'type': 'custom_tool_call_output', 'output': 'HUGE ' * 2000}},
            {'type': 'response_item', 'timestamp': '2025-08-01T10:00:02Z',
             'payload': {'type': 'message', 'role': 'assistant', 'content': [{'type': 'output_text', 'text': 'ignore'}]}},
            {'type': 'event_msg', 'timestamp': '2025-08-01T10:00:03Z',
             'payload': {'type': 'user_message', 'message': '请检查 {"type":"reasoning","role":"assistant"} 为什么报错'}},
        ])
        quoted = self.run_cli('--year', '2025', '--sources', 'codex', '--out', str(self.folder / 'quoted.html'))
        self.assertEqual(quoted['inputs'], 1)
        self.assertIn('reasoning', quoted['review']['first'])

    def test_first_prompt_url_and_path_option_a(self):
        # Case A: Bare Figma link as first prompt -> clean local summary + needs_llm.first + first_session context
        self.rows('figma_bare.jsonl', [
            dict(id='1', agent='Codex', session='s1', timestamp='2025-01-03T10:00:00+00:00',
                 text='https://www.figma.com/design/abc123XYZ987654/My-App-Design?node-id=12-34&t=9999', role='user'),
            dict(id='2', agent='Codex', session='s1', timestamp='2025-01-03T10:01:00+00:00',
                 text='帮我按这个设计稿写一个响应式卡片组件，支持深色模式。', role='user'),
            dict(id='3', agent='Codex', session='s2', timestamp='2025-01-04T10:00:00+00:00',
                 text='另外一个会话的输入', role='user'),
        ])
        out_a = self.folder / 'figma_bare.html'
        meta_a = self.run_cli('--year', '2025', '--jsonl', str(self.folder / 'figma_bare.jsonl'), '--out', str(out_a))
        self.assertEqual(meta_a['review']['first'], '发来了一个 Figma 链接。')
        self.assertNotIn('https://www.figma.com', out_a.read_text(encoding='utf-8'))
        data_a = json.loads(out_a.read_text(encoding='utf-8').split('<script id="data" type="application/json">')[1].split('</script>')[0])
        self.assertTrue(data_a['memories'][0]['summarized'])
        self.assertFalse(data_a['memories'][0]['whole'])
        self.assertIn('first', meta_a['needs_llm'])
        self.assertIn('url', meta_a['needs_llm']['first']['reasons'])
        fs = meta_a['llm_context']['first_session']
        self.assertIn('figma.com', fs['first_raw'])
        self.assertEqual(fs['follow_ups'], ['帮我按这个设计稿写一个响应式卡片组件，支持深色模式。'])

        # Agent refines first prompt using first_session context via --patch
        patched = self.run_cli('--patch', str(out_a), '--patch-json',
                               json.dumps({'first': '发来一份 Figma 设计稿，开启这一年的第一次响应式卡片还原。'}, ensure_ascii=False))
        self.assertTrue(patched['patched'] and patched['verified'])
        self.assertEqual(patched['review']['first'], '发来一份 Figma 设计稿，开启这一年的第一次响应式卡片还原。')

        # Case B: URL + natural language -> collapses URL into readable tag, keeps human intent
        self.rows('figma_mixed.jsonl', [
            dict(id='1', agent='Codex', session='s1', timestamp='2025-01-05T10:00:00+00:00',
                 text='https://www.figma.com/design/abc123/App?node-id=1-2 帮我把这个登录页还原成代码', role='user'),
        ])
        out_b = self.folder / 'figma_mixed.html'
        meta_b = self.run_cli('--year', '2025', '--jsonl', str(self.folder / 'figma_mixed.jsonl'), '--out', str(out_b))
        self.assertEqual(meta_b['review']['first'], '[Figma 链接] 帮我把这个登录页还原成代码')
        self.assertNotIn('node-id=1-2', out_b.read_text(encoding='utf-8'))

        # Case C: Bare local file path -> basename-only summary, never leaks parent path
        self.rows('path_bare.jsonl', [
            dict(id='1', agent='Codex', session='s1', timestamp='2025-01-06T10:00:00+00:00',
                 text='/Users/alice/Downloads/quarterly-report.pdf', role='user'),
        ])
        out_c = self.folder / 'path_bare.html'
        meta_c = self.run_cli('--year', '2025', '--jsonl', str(self.folder / 'path_bare.jsonl'), '--out', str(out_c))
        self.assertEqual(meta_c['review']['first'], '发来了一个本地文件（quarterly-report.pdf）。')
        self.assertNotIn('/Users/alice', out_c.read_text(encoding='utf-8'))

    def test_zstd_node_worker_multiframe_and_early_break(self):
        sys.path.insert(0, str(ROOT))
        import zst
        node_bin = zst._find_node_zstd()
        if not node_bin:
            self.skipTest('Node.js v22.15+ with zlib.createZstdDecompress not installed')
        # Build multi-frame valid session, subagent session (early break), and corrupt file via Node
        codex_dir = self.folder / '.codex/sessions/2025/05/01'
        codex_dir.mkdir(parents=True, exist_ok=True)
        subprocess.run([node_bin, '-e', r"""
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const dir = process.argv[1];
const f1 = zlib.zstdCompressSync(Buffer.from(JSON.stringify({type:'session_meta',timestamp:'2025-05-01T10:00:00Z',payload:{id:'m1',source:'cli'}}) + '\n'));
const f2 = zlib.zstdCompressSync(Buffer.from(JSON.stringify({type:'event_msg',timestamp:'2025-05-01T10:01:00Z',payload:{type:'user_message',message:'多帧压缩也能一次读全！'}}) + '\n'));
fs.writeFileSync(path.join(dir, '01_multi.jsonl.zst'), Buffer.concat([f1, f2]));
const sub = [
  JSON.stringify({type:'session_meta',timestamp:'2025-05-01T10:00:00Z',payload:{id:'sub1',source:'subagent'}}),
  JSON.stringify({type:'event_msg',timestamp:'2025-05-01T10:01:00Z',payload:{type:'user_message',message:'SUBAGENT-SHOULD-SKIP'}}),
].join('\n') + '\n';
fs.writeFileSync(path.join(dir, '02_sub.jsonl.zst'), zlib.zstdCompressSync(Buffer.from(sub)));
fs.writeFileSync(path.join(dir, '03_bad.jsonl.zst'), Buffer.from('corrupt-zstd-payload'));
const ok2 = [
  JSON.stringify({type:'session_meta',timestamp:'2025-05-01T11:00:00Z',payload:{id:'m2',source:'cli'}}),
  JSON.stringify({type:'event_msg',timestamp:'2025-05-01T11:01:00Z',payload:{type:'user_message',message:'损坏文件之后依然正常读取！'}}),
].join('\n') + '\n';
fs.writeFileSync(path.join(dir, '04_after_bad.jsonl.zst'), zlib.zstdCompressSync(Buffer.from(ok2)));
""", str(codex_dir)], check=True)
        probe = (
            'import builtins, sys; '
            'real_import = builtins.__import__; '
            'builtins.__import__ = lambda name, *a, **kw: (_ for _ in ()).throw(ImportError(name)) '
            'if name in ("compression", "compression.zstd", "zstandard", "pyzstd") else real_import(name, *a, **kw); '
            'sys.path.insert(0, sys.argv[1]); '
            'import zst; zst._LIBZSTD = None; zst._find_zstd_cli = lambda: None; '
            'import run; sys.argv = ["run.py"] + sys.argv[2:]; raise SystemExit(run.main())'
        )
        out_html = self.folder / 'node_zst.html'
        res = subprocess.run([sys.executable, '-B', '-c', probe, str(ROOT), '--year', '2025', '--sources', 'codex',
                              '--out', str(out_html)], cwd=self.folder, capture_output=True, env=self.env)
        self.assertEqual(res.returncode, 0, res.stdout.decode('utf-8', 'replace') + res.stderr.decode('utf-8', 'replace'))
        meta = json.loads(res.stdout.decode('utf-8'))
        self.assertTrue(meta['ok'] and meta['verified'])
        self.assertEqual(meta['inputs'], 2)
        self.assertEqual(meta['warnings'], {'codex': {'errors': 1}})
        html_text = out_html.read_text(encoding='utf-8')
        self.assertIn('多帧压缩也能一次读全', html_text)
        self.assertNotIn('SUBAGENT-SHOULD-SKIP', html_text)

    def test_feedback_frequency_and_summary_persistence(self):
        texts = ['这回真省心，直接搞定'] * 100 + ['太棒了！'] * 2 + ['越改越乱了，回到上一版吧。']
        self.rows('feedback.jsonl', [dict(agent='Codex', session=str(i % 4), role='user',
                  timestamp=1736000000+i, text=text) for i, text in enumerate(texts)])
        out = self.folder / 'feedback.html'
        meta = self.run_cli('--year', '2025', '--jsonl', 'feedback.jsonl', '--out', str(out))
        lines = meta['llm_context']['candidates']
        def group(word):
            return next(x[1:].split()[0] for x in lines if word in x)
        def patch(ok=True, **fb):
            self.run_cli('--patch', str(out), '--patch-json', json.dumps(dict(feedback=fb)), expect_ok=ok)
            return json.loads(out.read_text(encoding='utf-8').split('<script id="data" type="application/json">')[1].split('</script>')[0]).get('feedback')
        labels = {group('真省心'): 'praise', group('太棒'): 'praise'}
        first = patch(labels=labels, praise=['用户认可了结果'], summarized={'praise':[0]})
        self.assertEqual(first['totals'], dict(praise=102, criticism=0))
        self.assertEqual(patch(labels=labels), first)
        second = patch(labels={group('越改'): 'criticism'}, criticism=['用户希望恢复旧版'], summarized={'criticism':[0]})
        self.assertEqual(second['summarized'], dict(praise=[0], criticism=[0]))
        self.assertEqual(second['totals'], dict(praise=102, criticism=1))
        self.assertEqual(patch(praise=['太棒了', '用户认可了结果'])['summarized'], dict(praise=[1], criticism=[0]))
        patch(False, totals={'praise': 3})
        patch(False, labels={'99999':'neutral'})
        self.assertEqual(patch(labels={group('真省心'):'neutral'})['totals']['praise'], 2)
        self.assertIsNone(patch(labels={group('太棒'):'neutral',group('越改'):'neutral'}))
        self.assertEqual(patch(labels=labels)['totals']['praise'], 102)

    def test_praise_recall_and_balanced_candidates(self):
        # 260 neutral/critical prompts with "你/这个" + only 3 praises -> praises must be detected AND preserved in llm_context
        rows = []
        for i in range(180):
            rows.append(dict(id=f'n{i}', agent='Codex', session='s1', timestamp=f'2025-03-{(i%20)+1:02d}T10:{i%60:02d}:00+00:00',
                             text=f'你帮我看看这个第 {i} 号文件里的配置为什么没生效', role='user'))
        for i in range(80):
            rows.append(dict(id=f'c{i}', agent='Codex', session='s2', timestamp=f'2025-04-{(i%20)+1:02d}T11:{i%60:02d}:00+00:00',
                             text=f'第 {i} 处排版太丑了，完全不对，请重改', role='user'))
        # False-positive traps that must NOT count as praise
        for idx, trap in enumerate(['请把这个页面改得非常好看', '帮我写一封非常感谢客户的邮件', 'this looks good, but it is broken']):
            rows.append(dict(id=f't{idx}', agent='Codex', session='s3', timestamp=f'2025-05-01T09:0{idx}:00+00:00',
                             text=trap, role='user'))
        # 2 natural praises caught by regex + 1 subtle colloquial praise for LLM
        rows.append(dict(id='p1', agent='Codex', session='s4', timestamp='2025-05-02T10:00:00+00:00', text='太强了，一次就跑通了！', role='user'))
        rows.append(dict(id='p2', agent='Codex', session='s4', timestamp='2025-05-02T10:05:00+00:00', text='谢谢，这版非常清晰！', role='user'))
        rows.append(dict(id='p3', agent='Codex', session='s4', timestamp='2025-05-02T10:10:00+00:00', text='这回真省心，直接搞定', role='user'))
        self.rows('praise_balance.jsonl', rows)

        out = self.folder / 'praise_balance.html'
        meta = self.run_cli('--year', '2025', '--jsonl', str(self.folder / 'praise_balance.jsonl'), '--out', str(out))
        data = json.loads(out.read_text(encoding='utf-8').split('<script id="data" type="application/json">')[1].split('</script>')[0])
        # Regex caught the 2 explicit praises and rejected all 3 traps
        self.assertEqual(data['feedback']['totals']['praise'], 2)
        self.assertEqual(data['feedback']['totals']['criticism'], 80)
        # Because praise_samples < 3, needs_llm.feedback fires AND all 3 praise candidates survive 260 noisy rows!
        self.assertIn('feedback', meta['needs_llm'])
        joined = '\n'.join(meta['llm_context']['candidates'])
        self.assertIn('太强了，一次就跑通了', joined)
        self.assertIn('谢谢，这版非常清晰', joined)
        self.assertIn('这回真省心，直接搞定', joined)


if __name__ == '__main__':
    unittest.main()
