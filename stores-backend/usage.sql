CREATE TABLE IF NOT EXISTS store_usage (
 day_art TEXT NOT NULL, store_number TEXT NOT NULL, poster TEXT NOT NULL,
 action TEXT NOT NULL, total INTEGER NOT NULL DEFAULT 1,
 PRIMARY KEY(day_art, store_number, poster, action)
);
CREATE VIEW IF NOT EXISTS uso_diario AS
 SELECT u.day_art AS fecha,u.store_number AS tienda,r.nombre,u.poster AS cartel,
 u.action AS accion,u.total AS cantidad FROM store_usage u
 LEFT JOIN registro_con_nombres r ON r.tienda=u.store_number;
