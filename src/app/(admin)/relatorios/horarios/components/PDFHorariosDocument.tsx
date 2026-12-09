import React from "react";
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Image,
} from "@react-pdf/renderer";

const styles = StyleSheet.create({
  page: {
    padding: 20,
    backgroundColor: "#ffffff",
    fontFamily: "Helvetica",
    flexDirection: "column",
  },
  header: {
    alignItems: "center",
    borderBottomWidth: 1,
    borderBottomColor: "#9ca3af", // gray-400 equivalent
    paddingBottom: 8,
    marginBottom: 8,
  },
  headerLogoRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  logo: {
    height: 40,
    marginRight: 10,
  },
  headerTitleBlock: {
    flexDirection: "column",
  },
  headerInstText: {
    fontSize: 10,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  headerCampusText: {
    fontSize: 9,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  headerDeptText: {
    fontSize: 10,
    fontWeight: "bold",
    textTransform: "uppercase",
    marginTop: 4,
  },
  headerCursoText: {
    fontSize: 10,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  headerTurmaText: {
    fontSize: 12,
    fontWeight: "bold",
    textTransform: "uppercase",
    marginTop: 4,
  },
  table: {
    width: "100%",
    borderWidth: 1,
    borderColor: "#000",
    flexDirection: "column",
    flex: 1,
  },
  tableRow: {
    flexDirection: "row",
    flex: 1,
  },
  tableHeaderRow: {
    flexDirection: "row",
  },
  tableRowIntervalo: {
    flexDirection: "row",
    backgroundColor: "#f3f4f6", // gray-100
    borderBottomWidth: 1,
    borderBottomColor: "#000",
  },
  tableColHeaderTime: {
    width: "16%",
    borderRightWidth: 1,
    borderRightColor: "#000",
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    backgroundColor: "#e5e7eb", // gray-200
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  tableColHeaderDay: {
    width: "16.8%",
    borderRightWidth: 1,
    borderRightColor: "#000",
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    backgroundColor: "#e5e7eb", // gray-200
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  tableColHeaderDayLast: {
    width: "16.8%",
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    backgroundColor: "#e5e7eb", // gray-200
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  headerText: {
    fontSize: 8,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  tableColTime: {
    width: "16%",
    borderRightWidth: 1,
    borderRightColor: "#000",
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    backgroundColor: "#f9fafb", // gray-50 equivalent
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  timeTextBig: {
    fontSize: 11,
    fontWeight: "bold",
    textAlign: "center",
  },
  timeTextSmall: {
    fontSize: 9,
    textAlign: "center",
  },
  tableColDay: {
    width: "16.8%",
    borderRightWidth: 1,
    borderRightColor: "#000",
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  tableColDayLast: {
    width: "16.8%",
    borderBottomWidth: 1,
    borderBottomColor: "#000",
    padding: 4,
    alignItems: "center",
    justifyContent: "center",
  },
  intervalText: {
    fontSize: 8,
    fontWeight: "bold",
    textAlign: "center",
    paddingVertical: 4,
    textTransform: "uppercase",
    letterSpacing: 1,
  },
  aulaBox: {
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  discText: {
    fontSize: 9,
    fontWeight: "bold",
    textAlign: "center",
    marginBottom: 2,
    lineHeight: 1.1,
  },
  salaText: {
    fontSize: 8,
    color: "#374151",
    textAlign: "center",
    marginBottom: 2,
    lineHeight: 1.1,
  },
  profText: {
    fontSize: 8,
    color: "#1f2937",
    fontWeight: "bold",
    textAlign: "center",
    lineHeight: 1.1,
  },
});

const diasSemana = [
  { id: "SEGUNDA", nome: "SEGUNDA" },
  { id: "TERCA", nome: "TERÇA" },
  { id: "QUARTA", nome: "QUARTA" },
  { id: "QUINTA", nome: "QUINTA" },
  { id: "SEXTA", nome: "SEXTA" },
];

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

const formatarHora = (hora: string) => (hora ? hora.substring(0, 5) : "");

interface PDFHorariosProps {
  paginas: any[];
  versaoAtivaDetalhes: any;
  // A URL base the client is running on, to resolve the image properly
  originUrl?: string; 
}

export const PDFHorariosDocument = ({ paginas, versaoAtivaDetalhes, originUrl }: PDFHorariosProps) => {
  const logoUrl = originUrl ? `${originUrl}/logo-ifnmg.png` : "/logo-ifnmg.png";
  const calcularEscalaFontes = (pagina: any) => {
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
    return Math.max(
      0.5,
      Math.min(1, Math.sqrt(8 / linhasTabela), 1 / Math.sqrt(maiorChoque)),
    );
  };

  return (
    <Document>
      {paginas.map((pagina: any, pageIndex: number) => {
        const escalaFontes = calcularEscalaFontes(pagina);
        return (
          <Page
          key={`page-${pageIndex}`}
          size="A4"
          orientation="landscape"
          style={styles.page}
        >
          <View wrap={false} style={{ flex: 1, flexDirection: "column" }}>
          {/* Cabeçalho */}
          <View style={styles.header}>
            <View style={styles.headerLogoRow}>
              <Image src={logoUrl} style={styles.logo} />
              <View style={styles.headerTitleBlock}>
                <Text style={[styles.headerInstText, { fontSize: 10 * escalaFontes }]}>
                  INSTITUTO FEDERAL DE EDUCAÇÃO, CIÊNCIA E TECNOLOGIA
                </Text>
                <Text style={[styles.headerCampusText, { fontSize: 9 * escalaFontes }]}>
                  NORTE DE MINAS GERAIS - Campus Januária
                </Text>
              </View>
            </View>

            <Text style={[styles.headerDeptText, { fontSize: 10 * escalaFontes }]}>
              DEPARTAMENTO DE ENSINO SUPERIOR
            </Text>
            <Text style={[styles.headerCursoText, { fontSize: 10 * escalaFontes }]}>
              COORDENAÇÃO DE CURSO {pagina.turma.curso_nome}
            </Text>
            <Text style={[styles.headerTurmaText, { fontSize: 12 * escalaFontes }]}>
              {pagina.turma.codigo} - {pagina.turnoNome} -{" "}
              {formatarSemestreInteligente(
                versaoAtivaDetalhes?.semestre,
                pagina.turma.curso_nome
              )}
            </Text>
          </View>

          {/* Tabela */}
          <View style={styles.table}>
            {/* Thead */}
            <View style={styles.tableHeaderRow}>
              <View style={styles.tableColHeaderTime}>
                <Text style={[styles.headerText, { fontSize: 8 * escalaFontes }]}>HORÁRIO</Text>
              </View>
              {diasSemana.map((d, index) => (
                <View
                  key={d.id}
                  style={
                    index === diasSemana.length - 1
                      ? styles.tableColHeaderDayLast
                      : styles.tableColHeaderDay
                  }
                >
                  <Text style={[styles.headerText, { fontSize: 8 * escalaFontes }]}>{d.nome}</Text>
                </View>
              ))}
            </View>

            {/* Tbody */}
            {pagina.slots.map((slot: any, slotIndex: number) => {
              let intervalo = null;
              if (slotIndex > 0) {
                const fimAnterior = pagina.slots[slotIndex - 1].hora_fim;
                if (slot.hora_inicio !== fimAnterior) {
                  intervalo = (
                    <View key={`intervalo-${slotIndex}`} style={styles.tableRowIntervalo}>
                      <View style={{ width: "100%" }}>
                        <Text style={[styles.intervalText, { fontSize: 8 * escalaFontes }]}>INTERVALO</Text>
                      </View>
                    </View>
                  );
                }
              }

              const isLastSlot = slotIndex === pagina.slots.length - 1;

              return (
                <React.Fragment key={slot.id}>
                  {intervalo}
                  <View style={styles.tableRow}>
                    {/* Célula Hora */}
                    <View
                      style={[
                        styles.tableColTime,
                        isLastSlot ? { borderBottomWidth: 0 } : {},
                      ]}
                    >
                      <Text style={[styles.timeTextBig, { fontSize: 11 * escalaFontes }]}>{slotIndex + 1}º</Text>
                      <Text style={[styles.timeTextSmall, { fontSize: 9 * escalaFontes }]}>
                        {formatarHora(slot.hora_inicio)}-
                        {formatarHora(slot.hora_fim)}
                      </Text>
                    </View>

                    {/* Células Dias */}
                    {diasSemana.map((dia, index) => {
                      const aulas = pagina.aulas.filter(
                        (a: any) =>
                          a.dia_semana === dia.id &&
                          String(a.slot_horario_id) === String(slot.id)
                      );
                      const isLastDay = index === diasSemana.length - 1;

                      return (
                        <View
                          key={dia.id}
                          style={[
                            isLastDay
                              ? styles.tableColDayLast
                              : styles.tableColDay,
                            isLastSlot ? { borderBottomWidth: 0 } : {},
                          ]}
                        >
                          {aulas.map((aula: any, aulaIndex: number) => (
                            <View
                              key={aula.id ?? `${aula.disciplina_id}-${aulaIndex}`}
                              style={[
                                styles.aulaBox,
                                {
                                  marginBottom:
                                    aulaIndex < aulas.length - 1
                                      ? 4 * escalaFontes
                                      : 0,
                                  borderTopWidth:
                                    aulaIndex > 0 ? 0.5 * escalaFontes : 0,
                                  borderTopColor: "#d1d5db",
                                  paddingTop:
                                    aulaIndex > 0 ? 2 * escalaFontes : 0,
                                },
                              ]}
                            >
                              <Text style={[styles.discText, { fontSize: 9 * escalaFontes }]}>
                                {aula.disciplina_nome}
                              </Text>
                              <Text
                                style={[
                                  styles.salaText,
                                  { fontSize: 8 * escalaFontes },
                                ]}
                              >
                                {aula.espaco_nome}
                              </Text>
                              <Text
                                style={[
                                  styles.profText,
                                  { fontSize: 8 * escalaFontes },
                                ]}
                              >
                                {aula.professor_nome}
                              </Text>
                            </View>
                          ))}
                        </View>
                      );
                    })}
                  </View>
                </React.Fragment>
              );
            })}
            </View>
          </View>
          </Page>
        );
      })}
    </Document>
  );
};
