# Relatório de teste geral do SGH

**Data:** 11/11/2026  
**Ambiente:** desenvolvimento local (`http://127.0.0.1:3000`)  
**Escopo:** build e lint, consulta pública de horários, tela de login, conexão de leitura ao banco e revisão das rotas de diagnóstico.

## Resumo

O servidor local iniciou e a interface pública carregou. A consulta de leitura ao banco funcionou e o build de produção foi concluído. O lint falhou com muitos erros estáticos. Os módulos administrativos não foram testados por dentro porque exigem autenticação institucional.

## Problemas e limitações identificados

### 1. ESLint falha com 495 erros e 82 avisos — alto

`npm run lint` terminou com código de saída 1. Foram encontrados problemas em 51 arquivos. A regra `@typescript-eslint/no-explicit-any` responde por 459 erros; também há 25 ocorrências de `react-hooks/set-state-in-effect`. Os arquivos com mais erros incluem `src/app/(admin)/lancamentos/components/ModoPlanilha.tsx` (72), `ModoGrade.tsx` (45), `src/app/(admin)/relatorios/visualizar-horarios/page.tsx` (37) e `src/app/(admin)/painel/page.tsx` (37).

**Impacto:** a verificação de qualidade estática não passa e não pode servir como gate de integração até os erros serem corrigidos ou a configuração ser ajustada.

### 2. Rotas de diagnóstico expõem dados sem autenticação — baixo

`GET /api/test-db` respondeu com sucesso sem sessão e retornou um registro de curso (ID e nome). A rota `src/app/api/test-env/route.ts` também está definida para retornar o URL do Supabase e os primeiros 15 caracteres da chave `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

**Impacto:** são informações de configuração e dados de diagnóstico desnecessários em rotas acessíveis sem autenticação. A chave referida é a chave pública `anon`, não uma chave secreta; não foi identificada exposição de `service_role`.

**Ação sugerida:** remover ou restringir essas rotas em ambientes publicados e evitar retornar valores de configuração.

### 3. Turma consultada sem horários cadastrados — cobertura de dados

Na consulta pública, selecionei `BSI - 1º PERÍODO` na versão atual `2026_V11.02 - 2026.2`. A tela informou “Nenhum horário cadastrado”. A interface exibiu corretamente a mensagem, mas não foi possível determinar se a ausência é esperada para essa turma ou uma falha de dados.

### 4. Áreas administrativas não validadas com sessão — limitação do teste

A tela de login carregou e apresentou a opção de autenticação Google institucional. Não foram fornecidas credenciais, então não foram exercitados cadastros, lançamentos, reservas, relatórios ou operações de administração após autenticação.

## Verificações concluídas

- **Servidor de desenvolvimento:** iniciou em `127.0.0.1:3000`.
- **Página pública:** carregou com filtros de versão e turma; o botão de PDF permaneceu desabilitado até uma seleção válida.
- **Consulta de horários:** a seleção de turma atualizou a página e mostrou o estado vazio para a turma testada.
- **Login:** carregou com a opção “ENTRAR COM GOOGLE” e o link de retorno à consulta pública.
- **Banco:** `GET /api/test-db` confirmou leitura da tabela `cursos`.
- **Build:** `npm run build` passou, compilou TypeScript e gerou as 26 páginas estáticas. Foi necessário permitir acesso de rede para baixar Geist, Geist Mono e Inter do Google Fonts.
- **Aviso de dependência:** o build avisou que Node.js 20 e anteriores estão depreciados pelo `@supabase/supabase-js`; o ambiente está usando Node `v20.19.2`.
- **Console do navegador:** nenhum erro ou aviso foi capturado nas páginas pública e de login durante a verificação.

## Resultado geral

**Parcialmente aprovado:** o servidor, as páginas públicas, a leitura de dados e o build funcionam. O lint falha e as rotas administrativas ainda precisam de uma rodada autenticada. Os dados de horários da turma selecionada merecem confirmação com a equipe responsável pela grade.
