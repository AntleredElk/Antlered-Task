from datetime import date,timedelta
from relay_api import elapsed_days

for weekday in range(7):
    start=date(2026,12,14)+timedelta(days=weekday)
    expected=0
    for days in range(370):
        end=start+timedelta(days=days)
        if days and end.weekday()<5:expected+=1
        assert elapsed_days(start,end,True)==expected
        assert elapsed_days(start,end,False)==days
    assert elapsed_days(end,start,True)==0
print('Weekday and calendar counts passed')
