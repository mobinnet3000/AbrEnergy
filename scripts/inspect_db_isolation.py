import psycopg2

for dbname in ['abrenv_db', 'test_abrenv_test']:
    try:
        conn = psycopg2.connect(dbname=dbname, user='postgres', password='postgres', host='localhost', port=5432)
        cur = conn.cursor()
        cur.execute("SELECT table_name FROM information_schema.tables WHERE table_schema='public';")
        tables = [r[0] for r in cur.fetchall()]
        cur.execute("SELECT count(*) FROM users_user;")
        user_count = cur.fetchone()[0]
        cur.execute("SELECT email, role FROM users_user;")
        users = cur.fetchall()
        print(f"[{dbname}] Connected! Total public tables: {len(tables)}, users_user count: {user_count}")
        for u in users:
            print(f"  - {u[0]} (role: {u[1]})")
        conn.close()
    except Exception as e:
        print(f"[{dbname}] Error: {e}")
