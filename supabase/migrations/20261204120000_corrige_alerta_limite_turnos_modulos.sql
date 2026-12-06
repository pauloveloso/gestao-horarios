-- Recalcula LIMITE_TURNOS por categoria temporal de referência.
-- Assim, categorias concorrentes podem compor os três turnos, enquanto módulos
-- sequenciais (por exemplo, MODULO_1 e MODULO_2) continuam separados.
-- Os demais alertas da view base e a simetria de FIM_DE_SEMANA são preservados.
CREATE OR REPLACE VIEW public.vw_choques_horarios AS
WITH aulas_com_tempo AS (
  SELECT
    a.id,
    a.versao_id,
    a.professor_id,
    a.dia_semana,
    a.slot_horario_id,
    public.fn_classificar_tempo_aula(
      c.modalidade::text,
      a.modulo::text,
      v.semestre::text
    ) AS tempo_categoria
  FROM public.aulas a
  JOIN public.turmas t ON t.id = a.turma_id
  JOIN public.cursos c ON c.id = t.curso_id
  JOIN public.versoes_grade v ON v.id = a.versao_id
),
turnos_por_dia AS (
  SELECT
    referencia.professor_id,
    referencia.dia_semana,
    referencia.versao_id,
    referencia.tempo_categoria
  FROM aulas_com_tempo referencia
  JOIN aulas_com_tempo candidata
    ON candidata.professor_id = referencia.professor_id
   AND lower(candidata.dia_semana::text) = lower(referencia.dia_semana::text)
   AND candidata.versao_id = referencia.versao_id
   AND public.fn_conflitam_tempo(
     candidata.tempo_categoria,
     referencia.tempo_categoria
   )
  JOIN public.slots_horarios s ON s.id = candidata.slot_horario_id
  WHERE referencia.professor_id IS NOT NULL
  GROUP BY
    referencia.professor_id,
    referencia.dia_semana,
    referencia.versao_id,
    referencia.tempo_categoria
  HAVING count(DISTINCT s.turno) >= 3
),
alertas_limite_turnos AS (
  SELECT DISTINCT
    aula.id AS id_aula_foco,
    aula.versao_id,
    NULL::uuid AS id_aula_conflito,
    'LIMITE_TURNOS'::text AS tipo_choque,
    NULL::text AS mensagem_customizada
  FROM aulas_com_tempo aula
  JOIN turnos_por_dia alerta
    ON alerta.professor_id = aula.professor_id
   AND lower(alerta.dia_semana::text) = lower(aula.dia_semana::text)
   AND alerta.versao_id = aula.versao_id
   AND public.fn_conflitam_tempo(aula.tempo_categoria, alerta.tempo_categoria)
)
SELECT DISTINCT
  id_aula_foco,
  versao_id,
  id_aula_conflito,
  tipo_choque,
  mensagem_customizada
FROM public.vw_choques_horarios_base
WHERE tipo_choque <> 'LIMITE_TURNOS'

UNION

SELECT
  id_aula_foco,
  versao_id,
  id_aula_conflito,
  tipo_choque,
  mensagem_customizada
FROM alertas_limite_turnos

UNION

SELECT
  id_aula_conflito AS id_aula_foco,
  versao_id,
  id_aula_foco AS id_aula_conflito,
  tipo_choque,
  mensagem_customizada
FROM public.vw_choques_horarios_base
WHERE tipo_choque = 'FIM_DE_SEMANA'
  AND id_aula_conflito IS NOT NULL;
