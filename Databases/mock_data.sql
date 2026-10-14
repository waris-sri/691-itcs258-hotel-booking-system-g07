SET
	SEARCH_PATH TO itcs258_hotel_db;

-- Insert 50 Users
INSERT INTO
	"users" (user_id, name, email, password, role)
VALUES
	('U001', 'Admin One', 'admin1@mail.com', 'pass123', 'Admin'),
	('U002', 'Admin Two', 'admin2@mail.com', 'pass123', 'Admin'),
	('U003', 'User 3', 'user3@mail.com', 'pass123', 'Regular'),
	('U004', 'User 4', 'user4@mail.com', 'pass123', 'Regular'),
	('U005', 'User 5', 'user5@mail.com', 'pass123', 'Regular'),
	('U006', 'User 6', 'user6@mail.com', 'pass123', 'Regular'),
	('U007', 'User 7', 'user7@mail.com', 'pass123', 'Regular'),
	('U008', 'User 8', 'user8@mail.com', 'pass123', 'Regular'),
	('U009', 'User 9', 'user9@mail.com', 'pass123', 'Regular'),
	('U010', 'User 10', 'user10@mail.com', 'pass123', 'Regular'),
	('U011', 'User 11', 'user11@mail.com', 'pass123', 'Regular'),
	('U012', 'User 12', 'user12@mail.com', 'pass123', 'Regular'),
	('U013', 'User 13', 'user13@mail.com', 'pass123', 'Regular'),
	('U014', 'User 14', 'user14@mail.com', 'pass123', 'Regular'),
	('U015', 'User 15', 'user15@mail.com', 'pass123', 'Regular'),
	('U016', 'User 16', 'user16@mail.com', 'pass123', 'Regular'),
	('U017', 'User 17', 'user17@mail.com', 'pass123', 'Regular'),
	('U018', 'User 18', 'user18@mail.com', 'pass123', 'Regular'),
	('U019', 'User 19', 'user19@mail.com', 'pass123', 'Regular'),
	('U020', 'User 20', 'user20@mail.com', 'pass123', 'Regular'),
	('U021', 'User 21', 'user21@mail.com', 'pass123', 'Regular'),
	('U022', 'User 22', 'user22@mail.com', 'pass123', 'Regular'),
	('U023', 'User 23', 'user23@mail.com', 'pass123', 'Regular'),
	('U024', 'User 24', 'user24@mail.com', 'pass123', 'Regular'),
	('U025', 'User 25', 'user25@mail.com', 'pass123', 'Regular'),
	('U026', 'User 26', 'user26@mail.com', 'pass123', 'Regular'),
	('U027', 'User 27', 'user27@mail.com', 'pass123', 'Regular'),
	('U028', 'User 28', 'user28@mail.com', 'pass123', 'Regular'),
	('U029', 'User 29', 'user29@mail.com', 'pass123', 'Regular'),
	('U030', 'User 30', 'user30@mail.com', 'pass123', 'Regular'),
	('U031', 'User 31', 'user31@mail.com', 'pass123', 'Regular'),
	('U032', 'User 32', 'user32@mail.com', 'pass123', 'Regular'),
	('U033', 'User 33', 'user33@mail.com', 'pass123', 'Regular'),
	('U034', 'User 34', 'user34@mail.com', 'pass123', 'Regular'),
	('U035', 'User 35', 'user35@mail.com', 'pass123', 'Regular'),
	('U036', 'User 36', 'user36@mail.com', 'pass123', 'Regular'),
	('U037', 'User 37', 'user37@mail.com', 'pass123', 'Regular'),
	('U038', 'User 38', 'user38@mail.com', 'pass123', 'Regular'),
	('U039', 'User 39', 'user39@mail.com', 'pass123', 'Regular'),
	('U040', 'User 40', 'user40@mail.com', 'pass123', 'Regular'),
	('U041', 'User 41', 'user41@mail.com', 'pass123', 'Regular'),
	('U042', 'User 42', 'user42@mail.com', 'pass123', 'Regular'),
	('U043', 'User 43', 'user43@mail.com', 'pass123', 'Regular'),
	('U044', 'User 44', 'user44@mail.com', 'pass123', 'Regular'),
	('U045', 'User 45', 'user45@mail.com', 'pass123', 'Regular'),
	('U046', 'User 46', 'user46@mail.com', 'pass123', 'Regular'),
	('U047', 'User 47', 'user47@mail.com', 'pass123', 'Regular'),
	('U048', 'User 48', 'user48@mail.com', 'pass123', 'Regular'),
	('U049', 'User 49', 'user49@mail.com', 'pass123', 'Regular'),
	('U050', 'User 50', 'user50@mail.com', 'pass123', 'Regular');

-- Insert 50 Rooms
INSERT INTO
	"room" (room_id, description, capacity, price_per_night, detail, image_url, is_active)
VALUES
	(
		'R001',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r1.jpg',
		TRUE
	),
	(
		'R002',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r2.jpg',
		TRUE
	),
	(
		'R003',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r3.jpg',
		TRUE
	),
	(
		'R004',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r4.jpg',
		TRUE
	),
	(
		'R005',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r5.jpg',
		TRUE
	),
	(
		'R006',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r6.jpg',
		TRUE
	),
	(
		'R007',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r7.jpg',
		TRUE
	),
	(
		'R008',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r8.jpg',
		TRUE
	),
	(
		'R009',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r9.jpg',
		TRUE
	),
	(
		'R010',
		'Standard Single',
		1,
		100,
		'Basic amenities, city view',
		'/img/r10.jpg',
		TRUE
	),
	('R011', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r11.jpg', TRUE),
	('R012', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r12.jpg', TRUE),
	('R013', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r13.jpg', TRUE),
	('R014', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r14.jpg', TRUE),
	('R015', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r15.jpg', TRUE),
	('R016', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r16.jpg', TRUE),
	('R017', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r17.jpg', TRUE),
	('R018', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r18.jpg', TRUE),
	('R019', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r19.jpg', TRUE),
	('R020', 'Standard Double', 2, 150, 'Queen bed, balcony', '/img/r20.jpg', TRUE),
	('R021', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r21.jpg', TRUE),
	('R022', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r22.jpg', TRUE),
	('R023', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r23.jpg', TRUE),
	('R024', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r24.jpg', TRUE),
	('R025', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r25.jpg', TRUE),
	('R026', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r26.jpg', TRUE),
	('R027', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r27.jpg', TRUE),
	('R028', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r28.jpg', TRUE),
	('R029', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r29.jpg', TRUE),
	('R030', 'Deluxe Twin', 2, 180, 'Two twin beds, pool view', '/img/r30.jpg', TRUE),
	(
		'R031',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r31.jpg',
		TRUE
	),
	(
		'R032',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r32.jpg',
		TRUE
	),
	(
		'R033',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r33.jpg',
		TRUE
	),
	(
		'R034',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r34.jpg',
		TRUE
	),
	(
		'R035',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r35.jpg',
		TRUE
	),
	(
		'R036',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r36.jpg',
		TRUE
	),
	(
		'R037',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r37.jpg',
		TRUE
	),
	(
		'R038',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r38.jpg',
		TRUE
	),
	(
		'R039',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r39.jpg',
		TRUE
	),
	(
		'R040',
		'Executive Suite',
		4,
		300,
		'King bed, living area, ocean view',
		'/img/r40.jpg',
		TRUE
	),
	(
		'R041',
		'Penthouse',
		6,
		800,
		'Panoramic view, private pool',
		'/img/r41.jpg',
		TRUE
	),
	(
		'R042',
		'Penthouse',
		6,
		800,
		'Panoramic view, private pool',
		'/img/r42.jpg',
		TRUE
	),
	(
		'R043',
		'Penthouse',
		6,
		800,
		'Panoramic view, private pool',
		'/img/r43.jpg',
		TRUE
	),
	(
		'R044',
		'Penthouse',
		6,
		800,
		'Panoramic view, private pool',
		'/img/r44.jpg',
		TRUE
	),
	(
		'R045',
		'Penthouse',
		6,
		800,
		'Panoramic view, private pool',
		'/img/r45.jpg',
		TRUE
	),
	(
		'R046',
		'Penthouse',
		6,
		800,
		'Panoramic view, private pool',
		'/img/r46.jpg',
		FALSE
	),
	('R047', 'Family Room', 5, 250, 'Two connecting rooms', '/img/r47.jpg', TRUE),
	('R048', 'Family Room', 5, 250, 'Two connecting rooms', '/img/r48.jpg', TRUE),
	('R049', 'Family Room', 5, 250, 'Two connecting rooms', '/img/r49.jpg', TRUE),
	('R050', 'Family Room', 5, 250, 'Two connecting rooms', '/img/r50.jpg', FALSE);

-- Insert 50 Bookings (Correlating U001-U050 with R001-R050)
INSERT INTO
	"booking" (booking_id, check_in_datetime, check_out_datetime, status, user_id, room_id)
VALUES
	('B001', '2026-09-01 14:00:00Z', '2026-09-03 11:00:00Z', 'Paid', 'U001', 'R001'),
	(
		'B002',
		'2026-09-02 14:00:00Z',
		'2026-09-04 11:00:00Z',
		'Approved',
		'U002',
		'R002'
	),
	(
		'B003',
		'2026-09-03 14:00:00Z',
		'2026-09-05 11:00:00Z',
		'Pending',
		'U003',
		'R003'
	),
	(
		'B004',
		'2026-09-04 14:00:00Z',
		'2026-09-06 11:00:00Z',
		'Cancelled',
		'U004',
		'R004'
	),
	('B005', '2026-09-05 14:00:00Z', '2026-09-07 11:00:00Z', 'Paid', 'U005', 'R005'),
	('B006', '2026-09-06 14:00:00Z', '2026-09-08 11:00:00Z', 'Paid', 'U006', 'R006'),
	(
		'B007',
		'2026-09-07 14:00:00Z',
		'2026-09-09 11:00:00Z',
		'Approved',
		'U007',
		'R007'
	),
	(
		'B008',
		'2026-09-08 14:00:00Z',
		'2026-09-10 11:00:00Z',
		'Pending',
		'U008',
		'R008'
	),
	(
		'B009',
		'2026-09-09 14:00:00Z',
		'2026-09-11 11:00:00Z',
		'Cancelled',
		'U009',
		'R009'
	),
	('B010', '2026-09-10 14:00:00Z', '2026-09-12 11:00:00Z', 'Paid', 'U010', 'R010'),
	('B011', '2026-09-11 14:00:00Z', '2026-09-13 11:00:00Z', 'Paid', 'U011', 'R011'),
	(
		'B012',
		'2026-09-12 14:00:00Z',
		'2026-09-14 11:00:00Z',
		'Approved',
		'U012',
		'R012'
	),
	(
		'B013',
		'2026-09-13 14:00:00Z',
		'2026-09-15 11:00:00Z',
		'Pending',
		'U013',
		'R013'
	),
	(
		'B014',
		'2026-09-14 14:00:00Z',
		'2026-09-16 11:00:00Z',
		'Cancelled',
		'U014',
		'R014'
	),
	('B015', '2026-09-15 14:00:00Z', '2026-09-17 11:00:00Z', 'Paid', 'U015', 'R015'),
	('B016', '2026-09-16 14:00:00Z', '2026-09-18 11:00:00Z', 'Paid', 'U016', 'R016'),
	(
		'B017',
		'2026-09-17 14:00:00Z',
		'2026-09-19 11:00:00Z',
		'Approved',
		'U017',
		'R017'
	),
	(
		'B018',
		'2026-09-18 14:00:00Z',
		'2026-09-20 11:00:00Z',
		'Pending',
		'U018',
		'R018'
	),
	(
		'B019',
		'2026-09-19 14:00:00Z',
		'2026-09-21 11:00:00Z',
		'Cancelled',
		'U019',
		'R019'
	),
	('B020', '2026-09-20 14:00:00Z', '2026-09-22 11:00:00Z', 'Paid', 'U020', 'R020'),
	('B021', '2026-09-21 14:00:00Z', '2026-09-23 11:00:00Z', 'Paid', 'U021', 'R021'),
	(
		'B022',
		'2026-09-22 14:00:00Z',
		'2026-09-24 11:00:00Z',
		'Approved',
		'U022',
		'R022'
	),
	(
		'B023',
		'2026-09-23 14:00:00Z',
		'2026-09-25 11:00:00Z',
		'Pending',
		'U023',
		'R023'
	),
	(
		'B024',
		'2026-09-24 14:00:00Z',
		'2026-09-26 11:00:00Z',
		'Cancelled',
		'U024',
		'R024'
	),
	('B025', '2026-09-25 14:00:00Z', '2026-09-27 11:00:00Z', 'Paid', 'U025', 'R025'),
	('B026', '2026-09-26 14:00:00Z', '2026-09-28 11:00:00Z', 'Paid', 'U026', 'R026'),
	(
		'B027',
		'2026-09-27 14:00:00Z',
		'2026-09-29 11:00:00Z',
		'Approved',
		'U027',
		'R027'
	),
	(
		'B028',
		'2026-09-28 14:00:00Z',
		'2026-09-30 11:00:00Z',
		'Pending',
		'U028',
		'R028'
	),
	(
		'B029',
		'2026-09-29 14:00:00Z',
		'2026-10-01 11:00:00Z',
		'Cancelled',
		'U029',
		'R029'
	),
	('B030', '2026-09-30 14:00:00Z', '2026-10-02 11:00:00Z', 'Paid', 'U030', 'R030'),
	('B031', '2026-10-01 14:00:00Z', '2026-10-03 11:00:00Z', 'Paid', 'U031', 'R031'),
	(
		'B032',
		'2026-10-02 14:00:00Z',
		'2026-10-04 11:00:00Z',
		'Approved',
		'U032',
		'R032'
	),
	(
		'B033',
		'2026-10-03 14:00:00Z',
		'2026-10-05 11:00:00Z',
		'Pending',
		'U033',
		'R033'
	),
	(
		'B034',
		'2026-10-04 14:00:00Z',
		'2026-10-06 11:00:00Z',
		'Cancelled',
		'U034',
		'R034'
	),
	('B035', '2026-10-05 14:00:00Z', '2026-10-07 11:00:00Z', 'Paid', 'U035', 'R035'),
	('B036', '2026-10-06 14:00:00Z', '2026-10-08 11:00:00Z', 'Paid', 'U036', 'R036'),
	(
		'B037',
		'2026-10-07 14:00:00Z',
		'2026-10-09 11:00:00Z',
		'Approved',
		'U037',
		'R037'
	),
	(
		'B038',
		'2026-10-08 14:00:00Z',
		'2026-10-10 11:00:00Z',
		'Pending',
		'U038',
		'R038'
	),
	(
		'B039',
		'2026-10-09 14:00:00Z',
		'2026-10-11 11:00:00Z',
		'Cancelled',
		'U039',
		'R039'
	),
	('B040', '2026-10-10 14:00:00Z', '2026-10-12 11:00:00Z', 'Paid', 'U040', 'R040'),
	('B041', '2026-10-11 14:00:00Z', '2026-10-13 11:00:00Z', 'Paid', 'U041', 'R041'),
	(
		'B042',
		'2026-10-12 14:00:00Z',
		'2026-10-14 11:00:00Z',
		'Approved',
		'U042',
		'R042'
	),
	(
		'B043',
		'2026-10-13 14:00:00Z',
		'2026-10-15 11:00:00Z',
		'Pending',
		'U043',
		'R043'
	),
	(
		'B044',
		'2026-10-14 14:00:00Z',
		'2026-10-16 11:00:00Z',
		'Cancelled',
		'U044',
		'R044'
	),
	('B045', '2026-10-15 14:00:00Z', '2026-10-17 11:00:00Z', 'Paid', 'U045', 'R045'),
	('B046', '2026-10-16 14:00:00Z', '2026-10-18 11:00:00Z', 'Paid', 'U046', 'R046'),
	(
		'B047',
		'2026-10-17 14:00:00Z',
		'2026-10-19 11:00:00Z',
		'Approved',
		'U047',
		'R047'
	),
	(
		'B048',
		'2026-10-18 14:00:00Z',
		'2026-10-20 11:00:00Z',
		'Pending',
		'U048',
		'R048'
	),
	(
		'B049',
		'2026-10-19 14:00:00Z',
		'2026-10-21 11:00:00Z',
		'Cancelled',
		'U049',
		'R049'
	),
	('B050', '2026-10-20 14:00:00Z', '2026-10-22 11:00:00Z', 'Paid', 'U050', 'R050');

-- Insert 50 Notification Events
INSERT INTO
	"notification_event" (event_id, event_type, message, booking_id, user_id)
VALUES
	('N001', 'Created', 'Your booking B001 has been received.', 'B001', 'U001'),
	('N002', 'Status_Changed', 'Your booking B002 is now Approved.', 'B002', 'U002'),
	('N003', 'Created', 'Your booking B003 has been received.', 'B003', 'U003'),
	('N004', 'Cancelled', 'Your booking B004 has been cancelled.', 'B004', 'U004'),
	('N005', 'Status_Changed', 'Your booking B005 is now Paid.', 'B005', 'U005'),
	('N006', 'Created', 'Your booking B006 has been received.', 'B006', 'U006'),
	('N007', 'Status_Changed', 'Your booking B007 is now Approved.', 'B007', 'U007'),
	('N008', 'Created', 'Your booking B008 has been received.', 'B008', 'U008'),
	('N009', 'Cancelled', 'Your booking B009 has been cancelled.', 'B009', 'U009'),
	('N010', 'Status_Changed', 'Your booking B010 is now Paid.', 'B010', 'U010'),
	('N011', 'Created', 'Your booking B011 has been received.', 'B011', 'U011'),
	('N012', 'Status_Changed', 'Your booking B012 is now Approved.', 'B012', 'U012'),
	('N013', 'Created', 'Your booking B013 has been received.', 'B013', 'U013'),
	('N014', 'Cancelled', 'Your booking B014 has been cancelled.', 'B014', 'U014'),
	('N015', 'Status_Changed', 'Your booking B015 is now Paid.', 'B015', 'U015'),
	('N016', 'Created', 'Your booking B016 has been received.', 'B016', 'U016'),
	('N017', 'Status_Changed', 'Your booking B017 is now Approved.', 'B017', 'U017'),
	('N018', 'Created', 'Your booking B018 has been received.', 'B018', 'U018'),
	('N019', 'Cancelled', 'Your booking B019 has been cancelled.', 'B019', 'U019'),
	('N020', 'Status_Changed', 'Your booking B020 is now Paid.', 'B020', 'U020'),
	('N021', 'Created', 'Your booking B021 has been received.', 'B021', 'U021'),
	('N022', 'Status_Changed', 'Your booking B022 is now Approved.', 'B022', 'U022'),
	('N023', 'Created', 'Your booking B023 has been received.', 'B023', 'U023'),
	('N024', 'Cancelled', 'Your booking B024 has been cancelled.', 'B024', 'U024'),
	('N025', 'Status_Changed', 'Your booking B025 is now Paid.', 'B025', 'U025'),
	('N026', 'Created', 'Your booking B026 has been received.', 'B026', 'U026'),
	('N027', 'Status_Changed', 'Your booking B027 is now Approved.', 'B027', 'U027'),
	('N028', 'Created', 'Your booking B028 has been received.', 'B028', 'U028'),
	('N029', 'Cancelled', 'Your booking B029 has been cancelled.', 'B029', 'U029'),
	('N030', 'Status_Changed', 'Your booking B030 is now Paid.', 'B030', 'U030'),
	('N031', 'Created', 'Your booking B031 has been received.', 'B031', 'U031'),
	('N032', 'Status_Changed', 'Your booking B032 is now Approved.', 'B032', 'U032'),
	('N033', 'Created', 'Your booking B033 has been received.', 'B033', 'U033'),
	('N034', 'Cancelled', 'Your booking B034 has been cancelled.', 'B034', 'U034'),
	('N035', 'Status_Changed', 'Your booking B035 is now Paid.', 'B035', 'U035'),
	('N036', 'Created', 'Your booking B036 has been received.', 'B036', 'U036'),
	('N037', 'Status_Changed', 'Your booking B037 is now Approved.', 'B037', 'U037'),
	('N038', 'Created', 'Your booking B038 has been received.', 'B038', 'U038'),
	('N039', 'Cancelled', 'Your booking B039 has been cancelled.', 'B039', 'U039'),
	('N040', 'Status_Changed', 'Your booking B040 is now Paid.', 'B040', 'U040'),
	('N041', 'Created', 'Your booking B041 has been received.', 'B041', 'U041'),
	('N042', 'Status_Changed', 'Your booking B042 is now Approved.', 'B042', 'U042'),
	('N043', 'Created', 'Your booking B043 has been received.', 'B043', 'U043'),
	('N044', 'Cancelled', 'Your booking B044 has been cancelled.', 'B044', 'U044'),
	('N045', 'Status_Changed', 'Your booking B045 is now Paid.', 'B045', 'U045'),
	('N046', 'Created', 'Your booking B046 has been received.', 'B046', 'U046'),
	('N047', 'Status_Changed', 'Your booking B047 is now Approved.', 'B047', 'U047'),
	('N048', 'Created', 'Your booking B048 has been received.', 'B048', 'U048'),
	('N049', 'Cancelled', 'Your booking B049 has been cancelled.', 'B049', 'U049'),
	('N050', 'Status_Changed', 'Your booking B050 is now Paid.', 'B050', 'U050');