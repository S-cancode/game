import os, json, subprocess, time
rows=[l.rstrip("\n").split("\t") for l in open("data/videos.tsv")]
for vid, title, dur in rows:
    out=f"data/meta/{vid}.json"
    if os.path.exists(out): continue
    for attempt in range(3):
        r=subprocess.run([".venv/bin/yt-dlp","--skip-download","-J",f"https://www.youtube.com/watch?v={vid}"],capture_output=True,text=True)
        if r.returncode==0 and r.stdout.strip():
            j=json.loads(r.stdout)
            json.dump({"id":vid,"title":j.get("title",title),"description":j.get("description",""),"chapters":[c.get("title") for c in (j.get("chapters") or [])],"tags":j.get("tags") or [],"duration":j.get("duration")},open(out,"w"))
            print("ok",vid,flush=True); break
        print("fail",vid,(r.stderr.strip().splitlines() or [''])[-1][:120],flush=True)
        time.sleep(20*(attempt+1))
    time.sleep(3)
print("done",flush=True)
