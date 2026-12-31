"""Pull contractors that list a website and a phone from Overture Maps (open data).
python3 pipeline/leads.py AL            -> work/leads-AL.csv
python3 pipeline/leads.py AL --trades   -> print the trade names first
Add --release 2026-12-16.0 (example) if the newest release can't be found."""
import argparse, json, pathlib, sys, urllib.request
import duckdb
BOX = {"AL": (-88.48, -84.88, 30.14, 35.02), "OK": (-103.01, -94.42, 33.61, 37.01)}
WANT = "plumb|hvac|heating|air_condition|furnace"
SKIP = "store|suppl|school|wholesale|manufactur|retail"
def newest():
    try: return json.load(urllib.request.urlopen("https://stac.overturemaps.org/catalog.json", timeout=30))["latest"]
    except Exception as e: sys.exit(f"Couldn't look up the newest release ({e}). Open stac.overturemaps.org, copy the release name and add --release <name>.")
def query(con, src, state, want, dst):
    w, e, s, n = BOX[state]
    con.execute(f"""COPY (SELECT id, names.primary AS name, taxonomy.primary AS trade, phones[1] AS phone, websites[1] AS website,
      addresses[1].locality AS city, addresses[1].region AS state, confidence FROM read_parquet($src, hive_partitioning=1)
      WHERE bbox.xmin BETWEEN $w AND $e AND bbox.ymin BETWEEN $s AND $n AND addresses[1].region = $st
        AND regexp_matches(lower(taxonomy.primary), $want) AND NOT regexp_matches(lower(taxonomy.primary), $skip)
        AND len(websites) > 0 AND len(phones) > 0 AND confidence >= 0.6 AND coalesce(operating_status,'open') = 'open'
      QUALIFY row_number() OVER (PARTITION BY phones[1] ORDER BY confidence DESC) = 1) TO '{dst}' (HEADER)""",
      dict(src=src, w=w, e=e, s=s, n=n, st=state, want=want, skip=SKIP))
def main():
    a = argparse.ArgumentParser(); a.add_argument("state", choices=BOX); a.add_argument("--release"); a.add_argument("--trades", action="store_true"); a.add_argument("--want", default=WANT); a.add_argument("--src"); a = a.parse_args()
    con = duckdb.connect(); src = a.src
    if not src:
        con.execute("INSTALL httpfs; LOAD httpfs; SET s3_region='us-west-2'")
        src = f"s3://overturemaps-us-west-2/release/{a.release or newest()}/theme=places/type=place/*"
    if a.trades:
        w, e, s, n = BOX[a.state]
        for t, c in con.execute("SELECT taxonomy.primary, count(*) FROM read_parquet($src, hive_partitioning=1) WHERE bbox.xmin BETWEEN $w AND $e AND bbox.ymin BETWEEN $s AND $n AND regexp_matches(lower(taxonomy.primary), 'plumb|hvac|heat|air|electric|roof|landscap|contract') GROUP BY 1 ORDER BY 2 DESC", dict(src=src, w=w, e=e, s=s, n=n)).fetchall(): print(c, t)
        return
    pathlib.Path("work").mkdir(exist_ok=True); dst = f"work/leads-{a.state}.csv"
    query(con, src, a.state, a.want, dst); n = con.execute("SELECT count(*) FROM read_csv($d)", {"d": dst}).fetchone()[0]
    print(f"{n} businesses in {dst}" if n else "No rows. Run again with --trades and adjust --want.")
if __name__ == "__main__": main()
