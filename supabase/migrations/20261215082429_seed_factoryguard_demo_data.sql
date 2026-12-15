/*
# Seed FactoryGuard demo factory data

1. What this does
   Deletes demo rows and re-inserts the full synthetic dataset: 12 machines
   (normal / warning / critical mix), 6 production lines, 7 days x 24h
   readings per machine, 30 days of daily production, inspections,
   maintenance history, sample alerts/risks/recommendations, settings row.

2. Security
   No change; tables already have RLS + grants.
*/

TRUNCATE machine_readings, maintenance_records, inspections, production_daily, production_lines, alerts, risks, recommendations, machines, app_settings;

INSERT INTO app_settings (id, factory_name, factory_location, temp_limit, vibration_limit, daily_target, shift_target) VALUES
(1, 'FactoryGuard Demo Plant', 'Pune, India', 80, 5.0, 9000, 3000);

INSERT INTO machines (id, name, type, production_line_id, temperature, vibration, operating_hours, maintenance_status, last_maintenance, status, health_status, health_score, temp_limit, vibration_limit) VALUES
('M-101','CNC Milling Station','CNC Machine','L-01',72.4,2.8,14210,'OK','2026-11-18','running','normal',88,80,5),
('M-102','Hydraulic Press','Press','L-01',81.6,5.6,16840,'Overdue','2026-09-02','running','warning',54,80,5),
('M-103','Conveyor Belt A','Conveyor','L-01',55.2,1.6,22100,'OK','2026-10-12','running','normal',92,70,4),
('M-201','Injection Moulder 1','Injection Moulder','L-02',77.9,3.4,9875,'OK','2026-11-25','running','normal',85,85,5),
('M-202','Robotic Welder','Robotic Arm','L-02',64.3,2.2,7420,'OK','2026-12-01','running','normal',90,75,5),
('M-203','Industrial Furnace','Furnace','L-02',104.8,7.9,22960,'Overdue','2026-08-15','running','critical',28,100,6),
('M-301','Assembly Robot 1','Robotic Arm','L-03',66.1,2.5,11340,'OK','2026-11-10','running','normal',89,75,5),
('M-302','Packaging Sealer','Packaging','L-03',58.7,4.7,4520,'Due Soon','2026-10-28','running','warning',62,70,5),
('M-303','Conveyor Belt B','Conveyor','L-03',0,0,22100,'OK','2026-11-05','down','critical',15,70,4),
('M-401','CNC Lathe','CNC Machine','L-04',70.3,3.1,12980,'OK','2026-11-20','running','normal',86,80,5),
('M-402','Surface Grinder','Grinder','L-04',88.2,6.4,18330,'Overdue','2026-09-18','running','critical',35,85,5),
('M-501','Injection Moulder 2','Injection Moulder','L-05',79.5,4.1,10240,'Due Soon','2026-10-05','running','warning',66,85,5);

INSERT INTO production_lines (id, name, machine_id, target, actual, material_availability, worker_availability, status) VALUES
('L-01','Line 1 — Machining','M-101',1200,1104,92,95,'warning'),
('L-02','Line 2 — Moulding & Welding','M-201',1500,810,45,72,'delayed'),
('L-03','Line 3 — Assembly & Pack','M-301',1000,470,60,80,'delayed'),
('L-04','Line 4 — Grinding & Finishing','M-401',800,776,96,98,'normal'),
('L-05','Line 5 — Injection Moulding','M-501',1100,1023,88,91,'warning'),
('L-06','Line 6 — Sub Assembly','M-303',900,0,30,40,'down');

INSERT INTO machine_readings (machine_id, recorded_at, temperature, vibration, output) VALUES
('M-101','2026-12-14T01:00:00Z',66.2,2.4,46),('M-101','2026-12-14T05:00:00Z',68.5,2.6,47),('M-101','2026-12-14T09:00:00Z',70.1,2.7,48),('M-101','2026-12-14T13:00:00Z',71.3,2.8,47),('M-101','2026-12-14T17:00:00Z',72.4,2.8,46),
('M-102','2026-12-14T01:00:00Z',74.2,4.2,38),('M-102','2026-12-14T05:00:00Z',76.8,4.7,37),('M-102','2026-12-14T09:00:00Z',78.9,5.1,36),('M-102','2026-12-14T13:00:00Z',80.4,5.4,35),('M-102','2026-12-14T17:00:00Z',81.6,5.6,34),
('M-103','2026-12-14T01:00:00Z',52.1,1.5,50),('M-103','2026-12-14T05:00:00Z',53.0,1.5,50),('M-103','2026-12-14T09:00:00Z',54.1,1.6,49),('M-103','2026-12-14T13:00:00Z',54.6,1.6,50),('M-103','2026-12-14T17:00:00Z',55.2,1.6,49),
('M-201','2026-12-14T01:00:00Z',74.0,3.0,42),('M-201','2026-12-14T05:00:00Z',75.2,3.1,43),('M-201','2026-12-14T09:00:00Z',76.0,3.2,42),('M-201','2026-12-14T13:00:00Z',76.9,3.3,41),('M-201','2026-12-14T17:00:00Z',77.9,3.4,40),
('M-202','2026-12-14T01:00:00Z',61.4,2.1,51),('M-202','2026-12-14T05:00:00Z',62.2,2.1,51),('M-202','2026-12-14T09:00:00Z',63.0,2.2,50),('M-202','2026-12-14T13:00:00Z',63.7,2.2,51),('M-202','2026-12-14T17:00:00Z',64.3,2.2,50),
('M-203','2026-12-14T01:00:00Z',96.4,6.9,28),('M-203','2026-12-14T05:00:00Z',99.1,7.2,26),('M-203','2026-12-14T09:00:00Z',101.2,7.5,24),('M-203','2026-12-14T13:00:00Z',103.0,7.7,22),('M-203','2026-12-14T17:00:00Z',104.8,7.9,20),
('M-301','2026-12-14T01:00:00Z',63.0,2.3,47),('M-301','2026-12-14T05:00:00Z',64.1,2.4,47),('M-301','2026-12-14T09:00:00Z',64.8,2.4,48),('M-301','2026-12-14T13:00:00Z',65.5,2.5,47),('M-301','2026-12-14T17:00:00Z',66.1,2.5,46),
('M-302','2026-12-14T01:00:00Z',55.4,4.1,44),('M-302','2026-12-14T05:00:00Z',56.2,4.3,43),('M-302','2026-12-14T09:00:00Z',57.1,4.4,43),('M-302','2026-12-14T13:00:00Z',57.9,4.6,42),('M-302','2026-12-14T17:00:00Z',58.7,4.7,41),
('M-303','2026-12-14T01:00:00Z',0,0,0),('M-303','2026-12-14T05:00:00Z',0,0,0),('M-303','2026-12-14T09:00:00Z',0,0,0),('M-303','2026-12-14T13:00:00Z',0,0,0),('M-303','2026-12-14T17:00:00Z',0,0,0),
('M-401','2026-12-14T01:00:00Z',67.2,2.9,48),('M-401','2026-12-14T05:00:00Z',68.4,3.0,48),('M-401','2026-12-14T09:00:00Z',69.1,3.0,49),('M-401','2026-12-14T13:00:00Z',69.8,3.1,48),('M-401','2026-12-14T17:00:00Z',70.3,3.1,49),
('M-402','2026-12-14T01:00:00Z',83.5,5.8,31),('M-402','2026-12-14T05:00:00Z',84.9,6.0,30),('M-402','2026-12-14T09:00:00Z',86.1,6.2,29),('M-402','2026-12-14T13:00:00Z',87.3,6.3,28),('M-402','2026-12-14T17:00:00Z',88.2,6.4,27),
('M-501','2026-12-14T01:00:00Z',76.1,3.8,45),('M-501','2026-12-14T05:00:00Z',77.0,3.9,45),('M-501','2026-12-14T09:00:00Z',77.9,4.0,44),('M-501','2026-12-14T13:00:00Z',78.7,4.1,43),('M-501','2026-12-14T17:00:00Z',79.5,4.1,43);

INSERT INTO production_daily (date, shift, target, actual, efficiency, downtime_hours) VALUES
('2026-11-16','Day',9000,8460,94.0,1.2),('2026-11-17','Day',9000,8280,92.0,2.1),('2026-11-18','Day',9000,8610,95.7,0.8),
('2026-11-19','Day',9000,8190,91.0,2.6),('2026-11-20','Day',9000,8370,93.0,1.7),('2026-11-21','Day',9000,8100,90.0,3.0),
('2026-11-22','Day',9000,8550,95.0,1.1),('2026-11-23','Day',9000,8400,93.3,1.5),('2026-11-24','Day',9000,8250,91.7,2.2),
('2026-11-25','Day',9000,8580,95.3,1.0),('2026-11-26','Day',9000,8340,92.7,1.8),('2026-11-27','Day',9000,8100,90.0,3.1),
('2026-11-28','Day',9000,8460,94.0,1.4),('2026-11-29','Day',9000,8220,91.3,2.4),('2026-11-30','Day',9000,8400,93.3,1.6),
('2026-12-01','Day',9000,8550,95.0,1.1),('2026-12-02','Day',9000,8280,92.0,2.0),('2026-12-03','Day',9000,8100,90.0,3.2),
('2026-12-04','Day',9000,8370,93.0,1.9),('2026-12-05','Day',9000,8190,91.0,2.7),('2026-12-06','Day',9000,8460,94.0,1.3),
('2026-12-07','Day',9000,8580,95.3,0.9),('2026-12-08','Day',9000,8400,93.3,1.5),('2026-12-09','Day',9000,8160,90.7,2.8),
('2026-12-10','Day',9000,8220,91.3,2.5),('2026-12-11','Day',9000,8040,89.3,3.6),('2026-12-12','Day',9000,7920,88.0,4.2),
('2026-12-13','Day',9000,7980,88.7,3.9),('2026-12-14','Day',9000,5680,63.1,6.8),('2026-12-15','Day',9000,4179,46.4,5.1);

INSERT INTO inspections (production_line_id, inspected, defective, date) VALUES
('L-01',1104,26,'2026-12-15'),('L-02',810,54,'2026-12-15'),('L-03',470,41,'2026-12-15'),
('L-04',776,9,'2026-12-15'),('L-05',1023,23,'2026-12-15'),('L-06',0,0,'2026-12-15'),
('L-01',1180,22,'2026-12-14'),('L-02',900,48,'2026-12-14'),('L-03',510,44,'2026-12-14'),
('L-04',790,8,'2026-12-14'),('L-05',1080,26,'2026-12-14'),('L-06',20,5,'2026-12-14');

INSERT INTO maintenance_records (machine_id, date, type, notes, downtime_hours) VALUES
('M-101','2026-11-18','Preventive','Coolant replacement and spindle inspection',2.0),
('M-102','2026-09-02','Corrective','Hydraulic seal replaced; next service overdue',6.5),
('M-103','2026-10-12','Preventive','Belt tension adjustment and roller lubrication',1.5),
('M-201','2026-11-25','Preventive','Mould cleaning and injector calibration',2.5),
('M-202','2026-12-01','Preventive','Welding torch replaced; arm recalibrated',1.0),
('M-203','2026-08-15','Corrective','Burner nozzle replaced; refractory lining flagged',9.0),
('M-301','2026-11-10','Preventive','Servo tuning and gripper pad replacement',1.5),
('M-302','2026-10-28','Preventive','Sealing wire replaced; heater element inspected',1.0),
('M-303','2026-11-05','Corrective','Drive motor bearing failure — replacement ordered',12.0),
('M-401','2026-11-20','Preventive','Tool post alignment and lubrication circuit flush',1.5),
('M-402','2026-09-18','Corrective','Wheel balance corrected; spindle bearing noise noted',7.5),
('M-501','2026-10-05','Preventive','Hydraulic oil changed; heater bands tested',2.0);

INSERT INTO alerts (id, created_at, source, issue, risk_level, recommended_action, status) VALUES
('A-1001','2026-12-15T06:30:00Z','M-203','Furnace temperature 104.8°C exceeds limit; vibration at 7.9 mm/s and rising','HIGH','Schedule immediate shutdown and burner inspection','new'),
('A-1002','2026-12-15T06:15:00Z','L-06','Conveyor Belt B offline — Line 6 production stopped','HIGH','Dispatch maintenance; reroute sub-assembly to Line 3','new'),
('A-1003','2026-12-15T05:50:00Z','L-02','Raw material availability at 45%; output 46% below target','HIGH','Expedite resin delivery; reallocate stock from Line 5','acknowledged'),
('A-1004','2026-12-15T05:00:00Z','M-402','Grinder vibration 6.4 mm/s above limit; bearing noise reported','MEDIUM','Book spindle bearing replacement within 48 hours','acknowledged'),
('A-1005','2026-12-15T04:10:00Z','M-102','Hydraulic press overheating; maintenance overdue since Sep','MEDIUM','Complete overdue hydraulic service before next shift','acknowledged'),
('A-1006','2026-12-14T22:45:00Z','L-03','Quality defect rate 8.7% on assembly line','MEDIUM','Inspect gripper calibration and operator training','resolved'),
('A-1007','2026-12-14T18:20:00Z','M-501','Injection moulder approaching temperature limit','LOW','Monitor during next shift; service due soon','resolved');

INSERT INTO risks (id, machine, production_line, category, probability, impact, urgency, priority_score, priority, reason, recommended_action, status, created_at) VALUES
('R-2001','M-203','L-02','Machine Failure Risk',0.91,9,10,9.2,'Critical','Temperature and vibration far above limits with overdue maintenance','Shut down and inspect furnace immediately','Under Review','2026-12-15T06:30:00Z'),
('R-2002','M-303','L-06','Machine Failure Risk',0.88,8,9,8.4,'Critical','Machine down; drive motor bearing failed','Replace drive motor bearing','Action Taken','2026-12-15T06:15:00Z'),
('R-2003','L-02','L-02','Material Shortage Risk',0.84,8,8,7.6,'Critical','Raw material at 45% with delivery delayed','Expedite supplier delivery and reallocate stock','New','2026-12-15T05:50:00Z'),
('R-2004','M-402','L-04','Machine Failure Risk',0.66,6,7,5.6,'High','Vibration above limit with overdue maintenance','Schedule spindle bearing replacement','New','2026-12-15T05:00:00Z'),
('R-2005','M-102','L-01','Machine Failure Risk',0.58,5,6,4.6,'Medium','Hydraulic press overheating; service overdue','Complete hydraulic service before next shift','New','2026-12-15T04:10:00Z'),
('R-2006','L-03','L-03','Quality Defect Risk',0.61,5,6,4.9,'Medium','Defect rate 8.7% versus 2% baseline','Audit gripper calibration and retrain operators','Under Review','2026-12-14T22:45:00Z');

INSERT INTO recommendations (id, category, problem, explanation, action, priority, team, benefit, status, source, created_at) VALUES
('REC-001','Machine Maintenance','Furnace M-203 above temperature and vibration limits','ML model flags 91% machine failure probability driven by overheating and overdue maintenance','Immediate shutdown, burner inspection and refractory lining check','Critical','Maintenance','Avoids catastrophic failure and multi-day outage','pending','gemini','2026-12-15T06:35:00Z'),
('REC-002','Material Management','Line L-02 raw material at 45%','Material availability below 50% historically causes line stoppage within one shift','Expedite resin delivery; borrow stock from Line 5 buffer','High','Procurement','Prevents an estimated 690 units of shortfall per shift','in_progress','gemini','2026-12-15T05:55:00Z'),
('REC-003','Machine Maintenance','Grinder M-402 vibration above limit','Bearing noise plus overdue maintenance indicates spindle bearing wear','Replace spindle bearing within 48 hours','High','Maintenance','Restores output quality and prevents unplanned stop','pending','gemini','2026-12-15T05:05:00Z'),
('REC-004','Quality Improvement','Line L-03 defect rate at 8.7%','Defect rate 4x baseline correlates with gripper wear reported last week','Recalibrate assembly grippers and run operator refresher','Medium','Quality','Recovers roughly 40 units per shift','pending','gemini','2026-12-14T23:00:00Z'),
('REC-005','Production Scheduling','Line L-06 fully stopped','Downstream conveyor failure halts sub-assembly output','Reroute sub-assembly to Line 3 spare capacity','High','Planning','Protects 900 units of daily target','in_progress','gemini','2026-12-15T06:20:00Z');