q(){ sudo -u postgres psql -d ev_platform -Atc "$1"; }
for t in $(q "select table_name from information_schema.columns where column_name='station_id' and table_schema='public' and table_name not in ('chargers','stations')"); do q "delete from $t where station_id in (select id from stations where owner_id=13)" >/dev/null; done
q "delete from charger_availability where charger_id in (select id from chargers where station_id in (select id from stations where owner_id=13))" >/dev/null 2>&1
q "delete from chargers where station_id in (select id from stations where owner_id=13)" >/dev/null
q "delete from stations where owner_id=13" >/dev/null
q "delete from host_profiles where user_id=13" >/dev/null
q "delete from notifications where user_id=13" >/dev/null
echo reset6 done
