-- Importar solo en una base MariaDB nueva y vacía. Sin datos de usuarios.

CREATE TABLE `actor` (
  `actor_id` int NOT NULL,
  `first_name` varchar(30) NOT NULL,
  `last_name` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `bill` (
  `bill_id` int NOT NULL,
  `bill_date` datetime NOT NULL DEFAULT current_timestamp(),
  `ticket_price` decimal(6,2) NOT NULL,
  `quantity` tinyint NOT NULL,
  `user_id` int NOT NULL,
  `movie_id` int NOT NULL,
  `room_id` int NOT NULL,
  `date_hour` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `bill_detail` (
  `bill_id` int NOT NULL,
  `seat_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `comment` (
  `user_id` int NOT NULL,
  `movie_id` int NOT NULL,
  `message` text NOT NULL,
  `rating` tinyint NOT NULL,
  `status` tinyint DEFAULT NULL COMMENT '0 = pendiente, 1 = aceptado, 2 = rechazado',
  `spoiler` tinyint NOT NULL COMMENT '0 = no es spoiler, 1 = es spoiler',
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `conversation` (
  `sender_id` int NOT NULL,
  `receiver_id` int NOT NULL,
  `date_hour` datetime NOT NULL,
  `content` text NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `director` (
  `director_id` int NOT NULL,
  `first_name` varchar(30) NOT NULL,
  `last_name` varchar(50) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `movie` (
  `movie_id` int NOT NULL,
  `title` varchar(50) NOT NULL,
  `description` text NOT NULL,
  `duration` int NOT NULL,
  `release_date` date NOT NULL,
  `country` varchar(30) NOT NULL,
  `age_rating` varchar(25) NOT NULL,
  `genre` varchar(30) NOT NULL,
  `poster` varchar(255) NOT NULL,
  `trailer_url` varchar(255) NOT NULL,
  `price` decimal(5,2) NOT NULL DEFAULT 5.00,
  `status` tinyint DEFAULT 1 COMMENT '0 = inactivo, 1 = activo'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `movie_actor` (
  `movie_id` int NOT NULL,
  `actor_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `movie_director` (
  `movie_id` int NOT NULL,
  `director_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `rol` (
  `rol_id` int NOT NULL,
  `name` varchar(30) NOT NULL,
  `description` varchar(150) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `room` (
  `room_id` int NOT NULL,
  `number` tinyint NOT NULL,
  `capacity` tinyint NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `schedule` (
  `movie_id` int NOT NULL,
  `room_id` int NOT NULL,
  `date_hour` datetime NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `schedule_seat` (
  `movie_id` int NOT NULL,
  `room_id` int NOT NULL,
  `date_hour` datetime NOT NULL,
  `seat_id` int NOT NULL,
  `status` tinyint NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `seat` (
  `seat_id` int NOT NULL,
  `seat_row` tinyint NOT NULL,
  `seat_number` tinyint NOT NULL,
  `room_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE `user` (
  `user_id` int NOT NULL,
  `name` varchar(50) NOT NULL,
  `surnames` varchar(100) NOT NULL,
  `email` varchar(150) NOT NULL,
  `password` varchar(255) NOT NULL,
  `rol_id` int NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

ALTER TABLE `actor`
  ADD PRIMARY KEY (`actor_id`);

ALTER TABLE `bill`
  ADD PRIMARY KEY (`bill_id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `movie_id` (`movie_id`,`room_id`,`date_hour`);

ALTER TABLE `bill_detail`
  ADD PRIMARY KEY (`bill_id`,`seat_id`),
  ADD KEY `seat_id` (`seat_id`);

ALTER TABLE `comment`
  ADD PRIMARY KEY (`user_id`,`movie_id`),
  ADD KEY `movie_id` (`movie_id`);

ALTER TABLE `conversation`
  ADD PRIMARY KEY (`sender_id`,`receiver_id`,`date_hour`),
  ADD KEY `receiver_id` (`receiver_id`);

ALTER TABLE `director`
  ADD PRIMARY KEY (`director_id`);

ALTER TABLE `movie`
  ADD PRIMARY KEY (`movie_id`);

ALTER TABLE `movie_actor`
  ADD PRIMARY KEY (`movie_id`,`actor_id`),
  ADD KEY `actor_id` (`actor_id`);

ALTER TABLE `movie_director`
  ADD PRIMARY KEY (`movie_id`,`director_id`),
  ADD KEY `director_id` (`director_id`);

ALTER TABLE `rol`
  ADD PRIMARY KEY (`rol_id`);

ALTER TABLE `room`
  ADD PRIMARY KEY (`room_id`);

ALTER TABLE `schedule`
  ADD PRIMARY KEY (`movie_id`,`room_id`,`date_hour`),
  ADD KEY `room_id` (`room_id`);

ALTER TABLE `schedule_seat`
  ADD PRIMARY KEY (`movie_id`,`room_id`,`date_hour`,`seat_id`),
  ADD KEY `seat_id` (`seat_id`);

ALTER TABLE `seat`
  ADD PRIMARY KEY (`seat_id`),
  ADD KEY `fk_seat_room` (`room_id`);

ALTER TABLE `user`
  ADD PRIMARY KEY (`user_id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD KEY `rol_id` (`rol_id`);

ALTER TABLE `actor`
  MODIFY `actor_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `bill`
  MODIFY `bill_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `director`
  MODIFY `director_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `movie`
  MODIFY `movie_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `rol`
  MODIFY `rol_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `room`
  MODIFY `room_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `seat`
  MODIFY `seat_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `user`
  MODIFY `user_id` int NOT NULL AUTO_INCREMENT;

ALTER TABLE `bill`
  ADD CONSTRAINT `bill_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`),
  ADD CONSTRAINT `bill_ibfk_2` FOREIGN KEY (`movie_id`,`room_id`,`date_hour`) REFERENCES `schedule` (`movie_id`, `room_id`, `date_hour`);

ALTER TABLE `bill_detail`
  ADD CONSTRAINT `bill_detail_ibfk_1` FOREIGN KEY (`bill_id`) REFERENCES `bill` (`bill_id`),
  ADD CONSTRAINT `bill_detail_ibfk_2` FOREIGN KEY (`seat_id`) REFERENCES `seat` (`seat_id`);

ALTER TABLE `comment`
  ADD CONSTRAINT `comment_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `user` (`user_id`),
  ADD CONSTRAINT `comment_ibfk_2` FOREIGN KEY (`movie_id`) REFERENCES `movie` (`movie_id`);

ALTER TABLE `conversation`
  ADD CONSTRAINT `conversation_ibfk_1` FOREIGN KEY (`sender_id`) REFERENCES `user` (`user_id`),
  ADD CONSTRAINT `conversation_ibfk_2` FOREIGN KEY (`receiver_id`) REFERENCES `user` (`user_id`);

ALTER TABLE `movie_actor`
  ADD CONSTRAINT `movie_actor_ibfk_1` FOREIGN KEY (`movie_id`) REFERENCES `movie` (`movie_id`),
  ADD CONSTRAINT `movie_actor_ibfk_2` FOREIGN KEY (`actor_id`) REFERENCES `actor` (`actor_id`);

ALTER TABLE `movie_director`
  ADD CONSTRAINT `movie_director_ibfk_1` FOREIGN KEY (`movie_id`) REFERENCES `movie` (`movie_id`) ON DELETE CASCADE,
  ADD CONSTRAINT `movie_director_ibfk_2` FOREIGN KEY (`director_id`) REFERENCES `director` (`director_id`) ON DELETE CASCADE;

ALTER TABLE `schedule`
  ADD CONSTRAINT `schedule_ibfk_1` FOREIGN KEY (`movie_id`) REFERENCES `movie` (`movie_id`) ON DELETE CASCADE ON UPDATE CASCADE,
  ADD CONSTRAINT `schedule_ibfk_2` FOREIGN KEY (`room_id`) REFERENCES `room` (`room_id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `schedule_seat`
  ADD CONSTRAINT `schedule_seat_ibfk_1` FOREIGN KEY (`movie_id`,`room_id`,`date_hour`) REFERENCES `schedule` (`movie_id`, `room_id`, `date_hour`),
  ADD CONSTRAINT `schedule_seat_ibfk_2` FOREIGN KEY (`seat_id`) REFERENCES `seat` (`seat_id`);

ALTER TABLE `seat`
  ADD CONSTRAINT `fk_seat_room` FOREIGN KEY (`room_id`) REFERENCES `room` (`room_id`) ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE `user`
  ADD CONSTRAINT `user_ibfk_1` FOREIGN KEY (`rol_id`) REFERENCES `rol` (`rol_id`);

START TRANSACTION;
INSERT INTO rol (rol_id, name) VALUES (1, 'cliente'), (2, 'administrador');

-- Cine-Clipse | 2026-12-18
INSERT INTO movie (movie_id,title,description,duration,release_date,country,age_rating,genre,poster,trailer_url,price,status) VALUES
(1, 'ThunderBolts', 'Un equipo poco habitual de supervillanos es reclutado por el gobierno para llevar a cabo misiones secretas: Yelena Belova, Bucky Barnes, Red Guardian, Ghost, Taskmaster y John Walker. Sin embargo, tras caer en una trampa letal tendida por Valentina Allegra de Fontaine, estos inadaptados se ven obligados a embarcarse en una misión extremadamente peligrosa que los confrontará con los aspectos más oscuros de su pasado.Para muchos, estamos ante la mejor película de Marvel donde nos reencontramos con personajes ya conocidos y conocemos a otros nuevos. Un film divertido, entretenido y que abre un nuevo horizonte en el estudio.', 126, '2025-04-30', 'Estados Unidos', '12', 'Acción', 'Thunderbolts_.avif', 'https://www.youtube.com/embed/w7ovxH7MGes', '5.00', 1),
(2, 'Lilo y Stitch', 'Ohana significa familia. Familia significa que estaremos juntos siempre y nunca te abandonará. Lilo y Stitch narra la divertida y conmovedora historia de una niña hawaiana solitaria y un extraterrestre fugitivo que la ayuda a recomponer su familia rota.', 107, '2025-05-22', 'Estados Unidos', 'APTA', 'Ciencia Ficción', 'Lilo_Y_Stitch.webp', 'https://www.youtube.com/embed/wIq4aE1nFs0', '5.00', 1),
(3, 'Until Dawn', 'Un año después de la misteriosa desaparición de su hermana Melanie, Clover y sus amigas se dirigen al remoto valle donde desapareció en busca de respuestas. Explorando un centro de visitantes abandonado, se encuentran acechadas por un asesino enmascarado y asesinadas horriblemente una a una... sólo para despertar y encontrarse de nuevo al principio de la misma noche. Atrapados en el valle, se ven obligados a revivir la pesadilla una y otra vez, sólo que cada vez la amenaza asesina es diferente, cada vez más aterradora que la anterior. Con la esperanza menguando, el grupo pronto se da cuenta de que les queda un número limitado de muertes, y la única forma de escapar es sobrevivir hasta el amanecer. Adaptación al cine del videojuego narrativo del mismo nombre lanzado en 2015, que mantendrá su esencia pero contará una historia original con otros personajes.', 103, '2025-04-25', 'Estados Unidos', '16', 'Terror', 'Until_Dawn.avif', 'https://www.youtube.com/embed/L_9Nhhl-h-g', '4.00', 1),
(8, 'Origen', 'Dom Cobb es un ladrón con la rara habilidad de entrar en los sueños de las personas y robar sus secretos más profundos. Su talento lo convierte en un codiciado especialista en espionaje corporativo, pero también lo condena a una vida como fugitivo. Su última misión podría devolverle su vida, si logra lo imposible: implantar una idea en lugar de robarla.

', 148, '2010-08-03', 'Estados Unidos', 'APTA', 'Acción', '1749067066049_OIP (2).jpg', 'https://www.youtube.com/embed/YoHD9XEInc0', '3.50', 1),
(11, 'Misión Imposible', 'Ethan Hunt y su equipo del IMF se enfrentan a su misión más peligrosa hasta la fecha: rastrear una nueva arma aterradora que amenaza a toda la humanidad antes de que caiga en las manos equivocadas. Con el control del futuro y el destino del mundo en juego, se inicia una carrera mortal alrededor del planeta.', 163, '2023-07-12', 'Estados Unidos', 'APTA', 'Acción', '1749245827377_R.jpg', 'https://www.youtube.com/embed/avz06PDqDbM', '3.49', 1);

INSERT INTO room (room_id,number,capacity) VALUES
(1, 1, 70),
(2, 2, 60);

INSERT INTO seat (seat_id,seat_row,seat_number,room_id) VALUES
(1, 1, 1, 1),
(2, 1, 2, 1),
(3, 1, 3, 1),
(4, 1, 4, 1),
(5, 1, 5, 1),
(6, 1, 6, 1),
(7, 1, 7, 1),
(8, 1, 8, 1),
(9, 1, 9, 1),
(10, 1, 10, 1),
(11, 2, 1, 1),
(12, 2, 2, 1),
(13, 2, 3, 1),
(14, 2, 4, 1),
(15, 2, 5, 1),
(16, 2, 6, 1),
(17, 2, 7, 1),
(18, 2, 8, 1),
(19, 2, 9, 1),
(20, 2, 10, 1),
(21, 3, 1, 1),
(22, 3, 2, 1),
(23, 3, 3, 1),
(24, 3, 4, 1),
(25, 3, 5, 1),
(26, 3, 6, 1),
(27, 3, 7, 1),
(28, 3, 8, 1),
(29, 3, 9, 1),
(30, 3, 10, 1),
(31, 4, 1, 1),
(32, 4, 2, 1),
(33, 4, 3, 1),
(34, 4, 4, 1),
(35, 4, 5, 1),
(36, 4, 6, 1),
(37, 4, 7, 1),
(38, 4, 8, 1),
(39, 4, 9, 1),
(40, 4, 10, 1),
(41, 5, 1, 1),
(42, 5, 2, 1),
(43, 5, 3, 1),
(44, 5, 4, 1),
(45, 5, 5, 1),
(46, 5, 6, 1),
(47, 5, 7, 1),
(48, 5, 8, 1),
(49, 5, 9, 1),
(50, 5, 10, 1),
(51, 6, 1, 1),
(52, 6, 2, 1),
(53, 6, 3, 1),
(54, 6, 4, 1),
(55, 6, 5, 1),
(56, 6, 6, 1),
(57, 6, 7, 1),
(58, 6, 8, 1),
(59, 6, 9, 1),
(60, 6, 10, 1),
(61, 7, 1, 1),
(62, 7, 2, 1),
(63, 7, 3, 1),
(64, 7, 4, 1),
(65, 7, 5, 1),
(66, 7, 6, 1),
(67, 7, 7, 1),
(68, 7, 8, 1),
(69, 7, 9, 1),
(70, 7, 10, 1),
(71, 1, 1, 2),
(72, 1, 2, 2),
(73, 1, 3, 2),
(74, 1, 4, 2),
(75, 1, 5, 2),
(76, 1, 6, 2),
(77, 1, 7, 2),
(78, 1, 8, 2),
(79, 1, 9, 2),
(80, 1, 10, 2),
(81, 2, 1, 2),
(82, 2, 2, 2),
(83, 2, 3, 2),
(84, 2, 4, 2),
(85, 2, 5, 2),
(86, 2, 6, 2),
(87, 2, 7, 2),
(88, 2, 8, 2),
(89, 2, 9, 2),
(90, 2, 10, 2),
(91, 3, 1, 2),
(92, 3, 2, 2),
(93, 3, 3, 2),
(94, 3, 4, 2),
(95, 3, 5, 2),
(96, 3, 6, 2),
(97, 3, 7, 2),
(98, 3, 8, 2),
(99, 3, 9, 2),
(100, 3, 10, 2),
(101, 4, 1, 2),
(102, 4, 2, 2),
(103, 4, 3, 2),
(104, 4, 4, 2),
(105, 4, 5, 2),
(106, 4, 6, 2),
(107, 4, 7, 2),
(108, 4, 8, 2),
(109, 4, 9, 2),
(110, 4, 10, 2),
(111, 5, 1, 2),
(112, 5, 2, 2),
(113, 5, 3, 2),
(114, 5, 4, 2),
(115, 5, 5, 2),
(116, 5, 6, 2),
(117, 5, 7, 2),
(118, 5, 8, 2),
(119, 5, 9, 2),
(120, 5, 10, 2),
(121, 6, 1, 2),
(122, 6, 2, 2),
(123, 6, 3, 2),
(124, 6, 4, 2),
(125, 6, 5, 2),
(126, 6, 6, 2),
(127, 6, 7, 2),
(128, 6, 8, 2),
(129, 6, 9, 2),
(130, 6, 10, 2);

INSERT INTO schedule (movie_id,room_id,date_hour) VALUES
(2, 1, '2025-06-02 18:00:00'),
(1, 2, '2025-06-02 18:00:00'),
(3, 1, '2025-06-02 19:00:00'),
(2, 2, '2025-06-02 21:00:00'),
(2, 1, '2025-06-03 14:00:00'),
(2, 1, '2025-06-04 12:00:00'),
(2, 1, '2025-06-04 18:00:00'),
(2, 2, '2025-06-04 19:00:00'),
(2, 2, '2025-06-04 22:00:00'),
(3, 1, '2025-06-04 23:00:00'),
(1, 2, '2025-06-05 17:00:00'),
(1, 2, '2025-06-05 19:06:00'),
(2, 1, '2025-06-06 17:00:00'),
(3, 1, '2025-06-06 22:00:00'),
(8, 2, '2025-06-06 22:00:00'),
(1, 2, '2025-06-07 17:00:00'),
(2, 1, '2025-06-09 17:00:00'),
(2, 2, '2025-06-09 20:00:00'),
(3, 1, '2025-06-10 16:00:00'),
(1, 2, '2025-06-10 18:00:00'),
(11, 1, '2025-06-10 20:00:00'),
(8, 1, '2025-06-11 20:00:00'),
(2, 1, '2025-06-14 17:00:00'),
(2, 2, '2025-06-14 19:00:00'),
(3, 1, '2025-06-14 22:00:00'),
(11, 1, '2025-06-15 18:00:00'),
(1, 2, '2025-06-16 13:00:00'),
(8, 1, '2025-06-19 22:12:00'),
(8, 1, '2025-06-21 22:10:00'),
(2, 1, '2025-10-19 18:00:00'),
(8, 1, '2025-10-19 22:00:00'),
(8, 2, '2025-10-20 13:00:00'),
(8, 1, '2025-10-20 18:00:00'),
(1, 2, '2025-10-20 18:00:00'),
(2, 1, '2025-10-20 20:50:00'),
(1, 1, '2025-10-22 17:00:00'),
(3, 2, '2025-10-24 12:55:00'),
(2, 1, '2026-12-17 18:19:00'),
(2, 1, '2026-12-19 17:20:00');

COMMIT;
