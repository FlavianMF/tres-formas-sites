-- só somas: nada aqui identifica uma pessoa
CREATE TABLE contagem (
  dia TEXT NOT NULL,
  tipo TEXT NOT NULL,   -- visita ou download
  livrinho TEXT NOT NULL,   -- vazio na visita
  rede TEXT NOT NULL,   -- instagram, tiktok, youtube, direto ou teste
  total INTEGER NOT NULL,
  PRIMARY KEY (dia, tipo, livrinho, rede)
);
