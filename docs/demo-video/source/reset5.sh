q(){ sudo -u postgres psql -d ev_platform -Atc "$1"; }
q "delete from notifications where booking_id in (select id from bookings where user_id=9 and id>6)" >/dev/null 2>&1
q "delete from bookings where user_id=9 and id>6" >/dev/null
q "delete from queue_entries where user_id=9" >/dev/null
q "update bookings set status='CHARGING', finished_at=null, review_stars=null, start_at=(now() at time zone 'Asia/Karachi') - interval '45 min', end_at=(now() at time zone 'Asia/Karachi') - interval '9 min', checked_in_at=(now() at time zone 'Asia/Karachi') - interval '44 min', overstay_minutes=0, overstay_warned_at=null, overstay_alerted_at=null where id=6"
q "update chargers set status='OCCUPIED' where id=7"
q "delete from reviews where booking_id=6" >/dev/null
