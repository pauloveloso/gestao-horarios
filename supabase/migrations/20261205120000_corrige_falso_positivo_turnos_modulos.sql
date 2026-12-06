-- Corrige falsos positivos de LIMITE_TURNOS quando uma categoria semestral
-- colide com módulos sequenciais em partes diferentes do calendário.
-- A view pública mantém as mesmas colunas e os demais tipos de alerta.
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
aulas_por_faixa_temporal AS (
  -- M1/Semestre 1
  SELECT a.*, 'M1_SEM1'::text AS faixa_temporal
  FROM aulas_com_tempo a
  WHERE a.tempo_categoria IN ('MODULO_1', 'SUPERIOR_SEM1', 'INTEGRAL')

  UNION ALL

  -- MODULO_2 com Semestre 1
  SELECT a.*, 'M2_SEM1'::text AS faixa_temporal
  FROM aulas_com_tempo a
  WHERE a.tempo_categoria IN ('MODULO_2', 'SUPERIOR_SEM1', 'INTEGRAL')

  UNION ALL

  -- MODULO_2 com Semestre 2; não se soma com a faixa anterior
  SELECT a.*, 'M2_SEM2'::text AS faixa_temporal
  FROM aulas_com_tempo a
  WHERE a.tempo_categoria IN ('MODULO_2', 'SUPERIOR_SEM2', 'INTEGRAL')

  UNION ALL

  -- M3/Semestre 2
  SELECT a.*, 'M3_SEM2'::text AS faixa_temporal
  FROM aulas_com_tempo a
  WHERE a.tempo_categoria IN ('MODULO_3', 'SUPERIOR_SEM2', 'INTEGRAL')
),
turnos_excedidos AS (
  SELECT
    a.professor_id,
    a.dia_semana,
    a.versao_id,
    a.faixa_temporal
  FROM aulas_por_faixa_temporal a
  JOIN public.slots_horarios s ON s.id = a.slot_horario_id
  WHERE a.professor_id IS NOT NULL
  GROUP BY
    a.professor_id,
    a.dia_semana,
    a.versao_id,
    a.faixa_temporal
  HAVING count(DISTINCT s.turno) >= 3
),
alertas_limite_turnos AS (
  SELECT DISTINCT
    aula.id AS id_aula_foco,
    aula.versao_id,
    NULL::uuid AS id_aula_conflito,
    'LIMITE_TURNOS'::text AS tipo_choque,
    NULL::text AS mensagem_customizada
  FROM aulas_por_faixa_temporal aula
  JOIN turnos_excedidos excedido
    ON excedido.professor_id = aula.professor_id
   AND lower(excedido.dia_semana::text) = lower(aula.dia_semana::text)
   AND excedido.versao_id = aula.versao_id
   AND excedido.faixa_temporal = aula.faixa_temporal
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
