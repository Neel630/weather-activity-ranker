# Working log

Written as I went: open questions, the assumption I committed to, decisions and what I cut.
Where I'd normally ask a PM, the question comes first and the assumption I went with is in **bold**.

## 1. Reading the brief: questions and assumptions

| # | Question I'd ask | Assumption I went with |
|---|---|---|
| 1 | What does "rank" mean: rank days within an activity, or activities against each other? | **So I am thinking of going with Both.** Per-day scores with each day's rank within its activity, plus activities ordered by weekly score. Cheap to return both. |
| 2 | "City or town" is ambiguous ("Springfield"). | **Geocoder's top hit**, optional `countryCode`, echo the resolved place. 
| 3 | Skiing in a *city*: score the city or nearby resorts? | **The city's coordinates.** No resort dataset; honest about what the service knows. |
