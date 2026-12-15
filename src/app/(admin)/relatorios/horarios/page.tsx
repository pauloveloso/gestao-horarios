"use client";

import React, { useState, useEffect, useRef } from "react";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import { BotaoExportarPDF } from "@/app/components/BotaoExportarPDF";
import { PDFHorariosDocument } from "./components/PDFHorariosDocument";
import { useMasterData } from "../../components/MasterDataContext";
import { Download, School, CalendarDays } from "lucide-react";

export default function QuadrosHorariosPage() {
  const [carregando, setCarregando] = useState(true);
  const conteudoRef = useRef<HTMLDivElement>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const [versoes, setVersoes] = useState<any[]>([]);
  const [semestres, setSemestres] = useState<string[]>([]);
  const [cursos, setCursos] = useState<any[]>([]);
  const [slotsTotais, setSlotsTotais] = useState<any[]>([]);

  const [semestreSelecionado, setSemestreSelecionado] = useState<string>("");
  const [cursoSelecionado, setCursoSelecionado] = useState<string>("");
  const [filtroModulo, setFiltroModulo] = useState<string>("TODOS");

  const [paginas, setPaginas] = useState<any[]>([]);
  const [versaoAtivaDetalhes, setVersaoAtivaDetalhes] = useState<any>(null);

  const diasSemana = [
    { id: "SEGUNDA", nome: "SEGUNDA" },
    { id: "TERCA", nome: "TERÇA" },
    { id: "QUARTA", nome: "QUARTA" },
    { id: "QUINTA", nome: "QUINTA" },
    { id: "SEXTA", nome: "SEXTA" },
  ];

  // INTELIGÊNCIA DE CABEÇALHO: Lê o nome do curso para saber se é Anual ou Semestral
  const formatarSemestreInteligente = (sem: string, nomeCurso: string) => {
    if (!sem || !sem.includes(".")) return sem;
    const [ano, periodo] = sem.split(".");

    const isIntegrado =
      nomeCurso?.toLowerCase().includes("integrado") ||
      nomeCurso?.toLowerCase().includes("técnico");

    if (isIntegrado) {
      return `ANO LETIVO DE ${ano}`;
    }

    return `${periodo === "1" ? "PRIMEIRO" : "SEGUNDO"} SEMESTRE LETIVO DE ${ano}`;
  };

  useEffect(() => {
    async function carregarFiltros() {
      const [{ data: versoesData }, { data: cursosData }, { data: slotsData }] =
        await Promise.all([
          supabase
            .from("versoes_grade")
            .select("*")
            .order("data_inicio_vigencia", { ascending: false }),
          supabase.from("cursos").select("*").order("nome"),
          supabase.from("slots_horarios").select("*").order("hora_inicio"),
        ]);

      if (slotsData) setSlotsTotais(slotsData);
      if (cursosData && cursosData.length > 0) setCursos(cursosData);

      if (versoesData && versoesData.length > 0) {
        setVersoes(versoesData);
        // Extrai os semestres organizacionais unificados (ex: 2026.1)
        const semestresUnicos = Array.from(
          new Set(versoesData.map((v) => v.semestre)),
        ).filter(Boolean) as string[];

        setSemestres(semestresUnicos);
        if (semestresUnicos.length > 0) {
          setSemestreSelecionado(semestresUnicos[0]);
        }
      } else {
        setCarregando(false);
      }
    }
    carregarFiltros();
  }, []);

  useEffect(() => {
    if (
      !semestreSelecionado ||
      !cursoSelecionado ||
      versoes.length === 0 ||
      slotsTotais.length === 0
    ) {
      setPaginas([]);
      setCarregando(false);
      return;
    }

    async function processarQuadros() {
      setCarregando(true);
      try {
        const versoesDoSemestre = versoes.filter(
          (v) => v.semestre === semestreSelecionado && v.status === "PUBLICADA",
        );
        if (versoesDoSemestre.length === 0) {
          setPaginas([]);
          setVersaoAtivaDetalhes(null);
          setCarregando(false);
          return;
        }

        const versaoAtiva = versoesDoSemestre[0];
        setVersaoAtivaDetalhes(versaoAtiva);

        const [
          { data: turmas },
          { data: aulas },
          { data: professores },
          { data: disciplinas },
          { data: espacos },
        ] = await Promise.all([
          supabase
            .from("turmas")
            .select("*")
            .eq("curso_id", cursoSelecionado)
            .order("codigo"),
          supabase.from("aulas").select("*").eq("versao_id", versaoAtiva.id),
          supabase.from("professores").select("*"),
          supabase.from("disciplinas").select("*"),
          supabase.from("espacos").select("*"),
        ]);

        const cursoObjeto = cursos.find(
          (c) => String(c.id) === String(cursoSelecionado),
        );
        const turmaIds = turmas?.map((t) => String(t.id)) || [];
        const aulasDoCurso = (aulas || []).filter((a) => {
          if (!turmaIds.includes(String(a.turma_id))) return false;
          if (filtroModulo === "TODOS") return true;
          const modulo = a.modulo || "INTEGRAL";
          return modulo === filtroModulo || modulo === "INTEGRAL";
        });

        const turnosBase = [
          {
            id: "MAT",
            nome: "MATUTINO",
            slots: slotsTotais.filter((s) => s.hora_inicio < "12:00"),
          },
          {
            id: "VESP",
            nome: "VESPERTINO",
            slots: slotsTotais.filter(
              (s) => s.hora_inicio >= "12:00" && s.hora_inicio < "18:00",
            ),
          },
          {
            id: "NOT",
            nome: "NOTURNO",
            slots: slotsTotais.filter((s) => s.hora_inicio >= "18:00"),
          },
        ];

        const paginasProcessadas: any[] = [];

        (turmas || []).forEach((turma) => {
          const aulasDaTurma = aulasDoCurso.filter(
            (a) => String(a.turma_id) === String(turma.id),
          );

          turnosBase.forEach((turno) => {
            const slotIdsDoTurno = turno.slots.map((s) => String(s.id));
            const aulasNoTurno = aulasDaTurma.filter((a) =>
              slotIdsDoTurno.includes(String(a.slot_horario_id)),
            );

            const slotsDaPagina = turno.slots.filter((s, index) => {
              if (index < 4) return true;
              return aulasNoTurno.some(
                (a) => String(a.slot_horario_id) === String(s.id),
              );
            });

            if (aulasNoTurno.length > 0) {
              paginasProcessadas.push({
                id: `${turma.id}-${turno.id}`,
                turma: {
                  ...turma,
                  curso_nome: cursoObjeto?.nome || "Curso Desconhecido",
                },
                turnoNome: turno.nome,
                slots: slotsDaPagina,
                aulas: aulasNoTurno.map((a) => ({
                  ...a,
                  disciplina_nome:
                    disciplinas?.find(
                      (d) => String(d.id) === String(a.disciplina_id),
                    )?.nome || "",
                  professor_nome:
                    professores?.find(
                      (p) => String(p.id) === String(a.professor_id),
                    )?.nome || "A definir",
                  espaco_nome:
                    espacos?.find((e) => String(e.id) === String(a.espaco_id))
                      ?.nome || "S/S",
                })),
              });
            }
          });
        });

        setPaginas(paginasProcessadas);
      } catch (error) {
        console.error("Erro ao processar dados dos quadros:", error);
      } finally {
        setCarregando(false);
      }
    }

    processarQuadros();
  }, [semestreSelecionado, cursoSelecionado, filtroModulo, versoes, slotsTotais, cursos]);

  const formatarHora = (hora: string) => (hora ? hora.substring(0, 5) : "");

  const getCursoNomeLimpo = () => {
    const cursoObjeto = cursos.find(
      (c) => String(c.id) === String(cursoSelecionado),
    );
    return cursoObjeto?.nome.replace(/[^a-zA-Z0-9]/g, "_") || "curso";
  };

  const getSiglaLimpa = () => {
    return semestreSelecionado.replace(/[^a-zA-Z0-9]/g, "_");
  };

  const QuadroHorario = ({ pagina, index }: { pagina: any; index: number }) => {
    const quantidadeIntervalos = pagina.slots.slice(1).filter(
      (slot: any, slotIndex: number) =>
        slot.hora_inicio !== pagina.slots[slotIndex].hora_fim,
    ).length;
    const maiorChoque = Math.max(
      1,
      ...diasSemana.flatMap((dia) =>
        pagina.slots.map(
          (slot: any) =>
            pagina.aulas.filter(
              (aula: any) =>
                aula.dia_semana === dia.id &&
                String(aula.slot_horario_id) === String(slot.id),
            ).length,
        ),
      ),
    );
    const linhasTabela = pagina.slots.length + quantidadeIntervalos;
    const escalaFontes = Math.max(
      0.5,
      Math.min(1, Math.sqrt(8 / linhasTabela), 1 / Math.sqrt(maiorChoque)),
    );

    return (
      <div
        id={`quadro-pdf-${index}`}
        className="bg-white text-black font-sans relative print-page-container p-10 border border-gray-300 my-4 shadow-md box-border flex flex-col"
      >
        <div className="text-center mb-3 flex flex-col gap-0 text-gray-900 border-b border-gray-400 pb-2">
          <div className="flex items-center justify-center gap-4 mb-1">
            <img
              src="/logo-ifnmg.png"
              alt="Logo IFNMG"
              className="h-10 w-auto object-contain block"
            />
            <div>
              <h1
                style={{ fontSize: `${14 * escalaFontes}px` }}
                className="font-bold uppercase leading-tight"
              >
                INSTITUTO FEDERAL DE EDUCAÇÃO, CIÊNCIA E TECNOLOGIA
              </h1>
              <h2
                style={{ fontSize: `${12 * escalaFontes}px` }}
                className="font-bold uppercase leading-tight"
              >
                NORTE DE MINAS GERAIS - Campus Januária
              </h2>
            </div>
          </div>

          <h3
            style={{ fontSize: `${14 * escalaFontes}px` }}
            className="font-bold uppercase tracking-wide mt-1"
          >
            DEPARTAMENTO DE ENSINO SUPERIOR
          </h3>
          <h4
            style={{ fontSize: `${14 * escalaFontes}px` }}
            className="font-bold uppercase"
          >
            COORDENAÇÃO DE CURSO {pagina.turma.curso_nome}
          </h4>
          <p
            style={{ fontSize: `${14 * escalaFontes}px` }}
            className="font-black mt-1 tracking-wider text-black uppercase"
          >
            {pagina.turma.codigo} - {pagina.turnoNome} -{" "}
            {formatarSemestreInteligente(
              versaoAtivaDetalhes?.semestre,
              pagina.turma.curso_nome,
            )}
          </p>
        </div>

        <div className="flex-1 flex flex-col overflow-hidden">
          <table className="w-full border-collapse border border-black text-xs h-full">
            <thead>
              <tr className="bg-gray-200 font-bold h-6">
                <th style={{ fontSize: `${11 * escalaFontes}px` }} className="border border-black py-0 px-1 w-24 text-center leading-none">
                  HORÁRIO
                </th>
                {diasSemana.map((dia) => (
                  <th
                    key={dia.id}
                    style={{ fontSize: `${11 * escalaFontes}px` }}
                    className="border border-black py-0 px-1 uppercase text-center leading-none"
                  >
                    {dia.nome}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {pagina.slots.map((slot: any, index: number) => {
                let intervalo = null;
                if (index > 0) {
                  const fimAnterior = pagina.slots[index - 1].hora_fim;
                  if (slot.hora_inicio !== fimAnterior) {
                    intervalo = (
                      <tr
                        key={`intervalo-${index}`}
                        className="bg-gray-100 font-bold h-5"
                      >
                        <td
                          colSpan={6}
                          style={{ fontSize: `${10 * escalaFontes}px` }}
                          className="border border-black py-0 px-1 text-center uppercase tracking-widest leading-none"
                        >
                          INTERVALO
                        </td>
                      </tr>
                    );
                  }
                }

                return (
                  <React.Fragment key={slot.id}>
                    {intervalo}
                    <tr>
                      <td
                  style={{ fontSize: `${15 * escalaFontes}px` }}
                  className="border border-black p-1 text-center font-bold align-middle bg-gray-50/30"
                >
                        {index + 1}º
                        <br />
                        <span style={{ fontSize: `${12 * escalaFontes}px` }} className="font-normal">
                          {formatarHora(slot.hora_inicio)}-
                          {formatarHora(slot.hora_fim)}
                        </span>
                      </td>
                      {diasSemana.map((dia) => {
                        const aulas = pagina.aulas.filter(
                          (a: any) =>
                            a.dia_semana === dia.id &&
                            String(a.slot_horario_id) === String(slot.id),
                        );

                        return (
                          <td
                            key={dia.id}
                            className="border border-black p-1 align-middle text-center w-1/5 bg-white"
                          >
                            {aulas.map((aula: any, aulaIndex: number) => (
                              <div
                                key={aula.id ?? `${aula.disciplina_id}-${aulaIndex}`}
                                style={{
                                  borderTop:
                                    aulaIndex > 0
                                      ? `${0.5 * escalaFontes}px solid #d1d5db`
                                      : undefined,
                                  paddingTop:
                                    aulaIndex > 0
                                      ? `${2 * escalaFontes}px`
                                      : undefined,
                                  marginTop:
                                    aulaIndex > 0
                                      ? `${2 * escalaFontes}px`
                                      : undefined,
                                }}
                                className="flex flex-col justify-center items-center text-center gap-1"
                              >
                                <span style={{ fontSize: `${13 * escalaFontes}px` }} className="font-bold leading-tight">
                                  {aula.disciplina_nome}
                                </span>
                                <span style={{ fontSize: `${11 * escalaFontes}px` }} className="text-gray-700 leading-tight">
                                  {aula.espaco_nome}
                                </span>
                                <span style={{ fontSize: `${11 * escalaFontes}px` }} className="text-gray-800 font-medium leading-tight">
                                  {aula.professor_nome}
                                </span>
                              </div>
                            ))}
                          </td>
                        );
                      })}
                    </tr>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  if (carregando && versoes.length === 0) {
    return (
      <div className="flex h-screen items-center justify-center bg-gray-50">
        <div className="w-12 h-12 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  const cursoSelecionadoObj = cursos.find(
    (c) => String(c.id) === String(cursoSelecionado),
  );
  const isCursoIntegrado =
    (cursoSelecionadoObj?.modalidade || "").toUpperCase() === "INTEGRADO" ||
    cursoSelecionadoObj?.nome?.toLowerCase().includes("integrado");

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
          .print-page-container {
            width: 297mm;
            height: 210mm;
            max-width: 297mm;
            max-height: 210mm;
            overflow: hidden;
            display: flex;
            flex-direction: column;
          }
        `,
        }}
      />

      <div className="space-y-6 pb-20">
        <header className="bg-green-900 p-4 shadow-sm rounded-xl text-white flex flex-col xl:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <Link
              href="/painel"
              className="bg-white/20 hover:bg-white/30 px-2.5 py-1.5 rounded text-xs font-bold transition-colors text-white whitespace-nowrap"
            >
              ⬅ Painel
            </Link>
            <div>
              <h1 className="text-base font-black uppercase tracking-tight text-white flex items-center gap-3">
                Quadros de Horários
              </h1>
              <p className="text-[10px] text-green-200 font-medium uppercase tracking-wider mt-1">
                Visualização Limpa e Exportação para PDF
              </p>
            </div>
          </div>

            <div className="flex items-center gap-2 flex-nowrap shrink-0 overflow-x-auto max-w-full">
              <div className="flex items-center gap-1.5 shrink-0">
                <label className="text-[11px] font-bold text-green-200 uppercase tracking-wider whitespace-nowrap">
                  Semestre:
                </label>
                <select
                  value={semestreSelecionado}
                  onChange={(e) => setSemestreSelecionado(e.target.value)}
                  className="bg-white text-green-800 border border-transparent rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none cursor-pointer hover:border-green-300 transition-all shadow-sm max-w-[130px] truncate h-9"
                >
                  {semestres.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <label className="text-[11px] font-bold text-green-200 uppercase tracking-wider whitespace-nowrap">
                  Curso:
                </label>
                <select
                  value={cursoSelecionado}
                  onChange={(e) => setCursoSelecionado(e.target.value)}
                  className="bg-white text-green-800 border border-transparent rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none cursor-pointer hover:border-green-300 transition-all shadow-sm max-w-[210px] truncate h-9"
                >
                  <option value="">Selecione um curso...</option>
                  {cursos.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>

              {isCursoIntegrado && (
                <div className="flex items-center gap-1.5 shrink-0">
                  <label className="text-[11px] font-bold text-green-200 uppercase tracking-wider whitespace-nowrap">
                    Módulo:
                  </label>
                  <select
                    value={filtroModulo}
                    onChange={(e) => setFiltroModulo(e.target.value)}
                    className="bg-white text-green-800 border border-transparent rounded-lg px-2.5 py-1.5 text-xs font-bold outline-none cursor-pointer hover:border-green-300 transition-all shadow-sm max-w-[155px] truncate h-9"
                  >
                    <option value="TODOS">Todos (Integral+M1..)</option>
                    <option value="INTEGRAL">Anual / Semestral</option>
                    <option value="MODULO_1">1º Trimestre (M1)</option>
                    <option value="MODULO_2">2º Trimestre (M2)</option>
                    <option value="MODULO_3">3º Trimestre (M3)</option>
                  </select>
                </div>
              )}

              <div className="shrink-0">
                <BotaoExportarPDF
                  disabled={!(isClient && paginas.length > 0)}
                  fileName={`QUADRO_HORARIOS_${getCursoNomeLimpo()}_${getSiglaLimpa()}.pdf`}
                  className="bg-green-600 hover:bg-green-500 text-white px-3.5 py-1.5 rounded-lg font-black text-xs uppercase tracking-widest transition-colors flex items-center justify-center gap-1.5 shadow-sm h-9 min-w-[125px] whitespace-nowrap"
                  document={
                    <PDFHorariosDocument
                      paginas={paginas}
                      versaoAtivaDetalhes={versaoAtivaDetalhes}
                      originUrl={typeof window !== "undefined" ? window.location.origin : ""}
                    />
                  }
                />
              </div>
            </div>
        </header>

        <main className="py-4 flex flex-col items-center overflow-x-auto">
          {carregando ? (
            <div className="flex justify-center my-20">
              <div className="w-10 h-10 border-4 border-green-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : !cursoSelecionado ? (
            <div className="text-center py-20 text-gray-500 bg-white max-w-xl mx-auto rounded-xl shadow border border-gray-200 p-6 my-10 w-full">
              <School className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="font-bold text-lg text-gray-700">
                Selecione um curso
              </p>
              <p className="text-sm text-gray-400 mt-1">
                Escolha o curso no filtro acima para visualizar e exportar os
                quadros de horários.
              </p>
            </div>
          ) : paginas.length === 0 ? (
            <div className="text-center py-20 text-gray-500 bg-white max-w-xl mx-auto rounded-xl shadow border border-gray-200 p-6 my-10 w-full">
              <CalendarDays className="w-16 h-16 mx-auto mb-4 text-gray-400" />
              <p className="font-bold text-lg text-gray-700">
                Nenhum horário localizado.
              </p>
              <p className="text-sm text-gray-400 mt-1">
                Não existem aulas cadastradas para o curso selecionado na versão
                do semestre organizacional {semestreSelecionado}.
              </p>
            </div>
          ) : (
            <div
              ref={conteudoRef}
              className="bg-transparent flex flex-col gap-8"
            >
              {paginas.map((pagina, index) => (
                <QuadroHorario key={pagina.id} pagina={pagina} index={index} />
              ))}
            </div>
          )}
        </main>
      </div>
    </>
  );
}
