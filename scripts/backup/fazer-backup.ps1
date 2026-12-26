<#
.SYNOPSIS
  Backup do banco de produção do Tech Solidário, executado por você, com a senha digitada na hora.

.DESCRIPTION
  Só lê o banco. O pg_dump abre uma transação somente leitura e as consultas de contagem são SELECT.
  Nada é alterado na produção e o histórico de migrations não é registrado.

  Gera, numa pasta nova (backup-AAAAMMDD-HHMM):
    banco.dump       esquemas public e interno: estrutura + dados (formato custom do pg_dump)
    auth.dump        só os dados de auth.users e auth.identities (para recriar os logins)
    contagens.csv    número de linhas por tabela, para conferir a restauração (sem dados pessoais)
    manifesto.json   data, versões e SHA-256 dos arquivos
  Depois roda o teste de restauração isolado (testar-restauracao.mjs), só na memória deste computador.

  A senha não é gravada em disco nem aparece na tela. Ela fica só na memória deste processo e é apagada no fim.

.PARAMETER Destino
  Pasta onde os backups ficam. Precisa estar fora de C:\Claude, do OneDrive e de qualquer repositório.
  Padrão: %USERPROFILE%\Backups\TechSolidario

.PARAMETER Servidor
  Endereço do "Session pooler" (porta 5432). Confira em: Supabase > projeto techsolidario2027 > botão "Connect" > Session pooler.

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\backup\fazer-backup.ps1
#>
param(
  [string]$Destino = (Join-Path $env:USERPROFILE 'Backups\TechSolidario'),
  [string]$Servidor = 'aws-0-ca-central-1.pooler.supabase.com',
  [int]$Porta = 5432,
  [switch]$SemTeste
)

$ErrorActionPreference = 'Stop'
$ProjetoProducao = 'iiykfvrxxuccfssmhdnr'
$Usuario = "postgres.$ProjetoProducao"

function Escrever-Passo($texto) { Write-Host "`n== $texto" -ForegroundColor Cyan }
function Parar($texto) { Write-Host "ERRO: $texto" -ForegroundColor Red; exit 1 }

# 1. Ferramentas do PostgreSQL 17 ou mais novas (o banco é 17.x)
Escrever-Passo 'Procurando pg_dump, pg_restore e psql'
$bin = $null
$cmd = Get-Command pg_dump -ErrorAction SilentlyContinue
if ($cmd) { $bin = Split-Path $cmd.Source }
if (-not $bin) {
  $achado = Get-ChildItem 'C:\Program Files\PostgreSQL' -Directory -ErrorAction SilentlyContinue |
    Sort-Object { [int]($_.Name -replace '\D', '') } -Descending |
    Where-Object { Test-Path (Join-Path $_.FullName 'bin\pg_dump.exe') } | Select-Object -First 1
  if ($achado) { $bin = Join-Path $achado.FullName 'bin' }
}
if (-not $bin) {
  Write-Host @'
O cliente do PostgreSQL não está instalado. Instale só as ferramentas de linha de comando (sem servidor):

  winget install -e --id PostgreSQL.PostgreSQL.17 --override "--mode unattended --unattendedmodeui minimal --disable-components server,pgAdmin,stackbuilder"

Depois feche e abra o terminal e rode este script de novo.
'@
  exit 1
}
$pgDump = Join-Path $bin 'pg_dump.exe'; $pgRestore = Join-Path $bin 'pg_restore.exe'; $psql = Join-Path $bin 'psql.exe'
$versao = (& $pgDump --version) -replace '[^\d\.]', ''
if ([int]($versao.Split('.')[0]) -lt 17) { Parar "pg_dump $versao é antigo. O banco é PostgreSQL 17: instale a versão 17 ou mais nova." }
Write-Host "pg_dump $versao em $bin"

# 2. Pasta de destino segura
Escrever-Passo 'Conferindo a pasta de destino'
$destinoCompleto = [System.IO.Path]::GetFullPath($Destino)
if ($destinoCompleto -match '(?i)^C:\\Claude' -or $destinoCompleto -match '(?i)OneDrive|Dropbox|Google Drive') {
  Parar "A pasta $destinoCompleto fica dentro do projeto ou de uma pasta sincronizada. Escolha outra com -Destino (ex.: um pendrive ou disco externo)."
}
$pasta = Join-Path $destinoCompleto ('backup-' + (Get-Date -Format 'yyyyMMdd-HHmm'))
if (Test-Path $pasta) { Parar "$pasta já existe. Espere um minuto e rode de novo." }
New-Item -ItemType Directory -Force -Path $pasta | Out-Null
# Só a sua conta do Windows acessa a pasta
& icacls $pasta /inheritance:r /grant:r "${env:USERNAME}:(OI)(CI)F" | Out-Null
Write-Host "Backup em $pasta (acesso só para $env:USERNAME)"

# 3. Senha digitada por você, só na memória
Escrever-Passo 'Senha do banco'
Write-Host 'É a senha do banco (Database password) do projeto techsolidario2027, não a da sua conta Supabase.'
$segura = Read-Host 'Senha' -AsSecureString
$ponteiro = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)

try {
  $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ponteiro)
  $env:PGSSLMODE = 'require'
  # Somente leitura. psql: 'set default_transaction_read_only' em cada sessão; pg_dump já lê em transação READ ONLY
  $conexao = @('-h', $Servidor, '-p', "$Porta", '-U', $Usuario, '-d', 'postgres')

  # 4. Teste de conexão (somente leitura)
  Escrever-Passo 'Testando a conexão'
  $info = & $psql @conexao -X -q -A -t -c 'set default_transaction_read_only = on' -c "select current_setting('server_version') || ' | somente leitura: ' || current_setting('transaction_read_only')"
  if ($LASTEXITCODE -ne 0) { Parar 'Não conectou. Confira a senha e o endereço do Session pooler (-Servidor).' }
  Write-Host "PostgreSQL $info"

  # 5. Contagem de linhas e assinatura (md5) do conteúdo de cada tabela: só números e códigos
  Escrever-Passo 'Contando as linhas de cada tabela'
  $sqlContagem = @'
select format('%s.%s', table_schema, table_name) as tabela,
       (xpath('/row/c/text()', query_to_xml(format('select count(*) as c from %I.%I', table_schema, table_name), false, true, '')))[1]::text::bigint as linhas,
       case when table_schema in ('public', 'interno') then
         (xpath('/row/h/text()', query_to_xml(format(
           'select md5(coalesce(string_agg(md5(t::text), '''' order by md5(t::text) collate "C"), '''')) as h from %I.%I t',
           table_schema, table_name), false, true, '')))[1]::text
       end as assinatura
from information_schema.tables
where table_type = 'BASE TABLE'
  and (table_schema in ('public', 'interno')
       or (table_schema = 'auth' and table_name in ('users', 'identities'))
       or (table_schema = 'storage' and table_name in ('buckets', 'objects')))
order by 1;
'@
  & $psql @conexao -X -q -A -F ',' -P footer=off -c 'set default_transaction_read_only = on' -c "set timezone = 'UTC'" -c $sqlContagem -o (Join-Path $pasta 'contagens.csv')
  if ($LASTEXITCODE -ne 0) { Parar 'Falhou a contagem das tabelas.' }
  Get-Content (Join-Path $pasta 'contagens.csv') | Select-Object -Skip 1 | ForEach-Object { $c = $_.Split(','); Write-Host ("  {0,-40} {1,8}" -f $c[0], $c[1]) }

  $fotos = (Get-Content (Join-Path $pasta 'contagens.csv') | Where-Object { $_ -like 'storage.objects,*' }) -replace '.*,', ''
  if ($fotos -and [int]$fotos -gt 0) {
    Write-Host "ATENÇÃO: há $fotos arquivo(s) no Storage. O pg_dump não copia os arquivos; veja o doc 15, seção Storage." -ForegroundColor Yellow
  }

  # 6. Cópia do banco (estrutura + dados de public e interno)
  Escrever-Passo 'Copiando os esquemas public e interno'
  & $pgDump @conexao -Fc --no-owner -n public -n interno -f (Join-Path $pasta 'banco.dump')
  if ($LASTEXITCODE -ne 0) { Parar 'pg_dump falhou (public e interno).' }

  # 7. Logins (só dados de auth.users e auth.identities)
  Escrever-Passo 'Copiando os logins (auth.users e auth.identities)'
  & $pgDump @conexao -Fc --data-only -t auth.users -t auth.identities -f (Join-Path $pasta 'auth.dump')
  if ($LASTEXITCODE -ne 0) { Parar 'pg_dump falhou (auth).' }
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ponteiro)
}

# 8. Conferência dos arquivos e manifesto
Escrever-Passo 'Conferindo os arquivos'
foreach ($arq in 'banco.dump', 'auth.dump') {
  & $pgRestore --list (Join-Path $pasta $arq) | Out-Null
  if ($LASTEXITCODE -ne 0) { Parar "$arq não abre no pg_restore." }
}
$arquivos = Get-ChildItem $pasta -File | ForEach-Object {
  [ordered]@{ nome = $_.Name; bytes = $_.Length; sha256 = (Get-FileHash $_.FullName -Algorithm SHA256).Hash.ToLower() }
}
$manifesto = [ordered]@{
  projeto = 'techsolidario2027'; criado_em = (Get-Date).ToString('o'); pg_dump = $versao
  servidor = "PostgreSQL $(($info -split ' ')[0])"; arquivos = $arquivos
}
$manifesto | ConvertTo-Json -Depth 4 | Out-File (Join-Path $pasta 'manifesto.json') -Encoding utf8
$arquivos | ForEach-Object { Write-Host ("  {0,-16} {1,10:N0} bytes  {2}" -f $_.nome, $_.bytes, $_.sha256.Substring(0, 16)) }

# 9. Teste de restauração isolado (memória, sem internet)
if (-not $SemTeste) {
  Escrever-Passo 'Teste de restauração isolado'
  $raiz = Resolve-Path (Join-Path $PSScriptRoot '..\..')
  Push-Location $raiz
  try { & node 'scripts/backup/testar-restauracao.mjs' $pasta --bin $bin } finally { Pop-Location }
  if ($LASTEXITCODE -ne 0) { Parar 'O teste de restauração encontrou problemas. O backup foi guardado, mas não confie nele até resolver.' }
}

# 10. Backups antigos (só lista; apagar é decisão sua)
$todos = Get-ChildItem $destinoCompleto -Directory -Filter 'backup-*' | Sort-Object Name -Descending
if ($todos.Count -gt 4) {
  Write-Host "`nHá $($todos.Count) backups. Pela rotina combinada ficam os 4 mais novos. Pode apagar (depois de conferir):" -ForegroundColor Yellow
  $todos | Select-Object -Skip 4 | ForEach-Object { Write-Host "  $($_.FullName)" }
}
Write-Host "`nPronto: $pasta" -ForegroundColor Green
Write-Host 'Leve uma cópia para um pendrive ou disco externo. Não envie para o GitHub, o OneDrive ou por WhatsApp/e-mail.'
