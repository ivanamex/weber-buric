-- STEP-83N: prices Mara never gave come out. The app hides a price that isn't in the table.
delete from prices where key in ('from_birthday', 'from_coaching', 'from_earlyStim', 'rental_per_hour', 'boarding_monthly');
