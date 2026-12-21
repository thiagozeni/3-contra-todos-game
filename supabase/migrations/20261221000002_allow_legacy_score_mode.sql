-- A quarentena 20260621000001 grava os envios sem token como mode='legacy', mas a
-- constraint criada em 20260620000001 só aceitava 'solo' e 'coop': todo envio dos apps
-- antigos falhava. 'legacy' passa a ser aceito e continua fora do ranking filtrado por modo.
alter table public.scores drop constraint if exists scores_mode_chk;
alter table public.scores add constraint scores_mode_chk check (mode in ('solo','coop','legacy'));
