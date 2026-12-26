<#
.SYNOPSIS
  Monta o banco do projeto de HOMOLOGAÇÃO: aplica as 5 migrations e os dados fictícios.

.DESCRIPTION
  Recusa o projeto de produção e qualquer banco que já tenha tabelas no esquema public.
  A senha do banco de homologação é digitada por você e não é gravada.

.PARAMETER Ref
  Identificador do projeto de homologação (o trecho antes de .supabase.co na URL do projeto).

.PARAMETER Servidor
  Endereço do "Session pooler" do projeto de homologação (botão "Connect" no painel do Supabase).

.EXAMPLE
  powershell -ExecutionPolicy Bypass -File scripts\homologacao\montar-banco.ps1 -Ref abcdefghijklmnopqrst -Servidor aws-0-sa-east-1.pooler.supabase.com
#>
param(
  [Parameter(Mandatory = $true)][string]$Ref,
  [Parameter(Mandatory = $true)][string]$Servidor,
  [int]$Porta = 5432
)
$ErrorActionPreference = 'Stop'
function Parar($texto) { Write-Host "ERRO: $texto" -ForegroundColor Red; exit 1 }

if ($Ref -eq 'iiykfvrxxuccfssmhdnr') { Parar 'Esse é o projeto de PRODUÇÃO. Este script só monta a homologação.' }
if ($Ref -notmatch '^[a-z]{20}$') { Parar "'$Ref' não parece um identificador de projeto do Supabase (20 letras minúsculas)." }

$psqlCmd = Get-Command psql -ErrorAction SilentlyContinue
$psql = if ($psqlCmd) { $psqlCmd.Source } else {
  (Get-ChildItem 'C:\Program Files\PostgreSQL\*\bin\psql.exe' -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1).FullName
}
if (-not $psql) { Parar 'psql não encontrado. Instale o cliente do PostgreSQL (veja docs/15-PROCEDIMENTO-DE-BACKUP.md).' }

$raiz = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$migrations = Get-ChildItem (Join-Path $raiz 'supabase\migrations\*.sql') | Sort-Object Name
$dados = Join-Path $raiz 'supabase\homologacao\dados-ficticios.sql'

Write-Host "Projeto de homologação: $Ref"
$segura = Read-Host 'Senha do banco de HOMOLOGAÇÃO' -AsSecureString
$ponteiro = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($segura)
try {
  $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($ponteiro)
  $env:PGSSLMODE = 'require'
  $conexao = @('-h', $Servidor, '-p', "$Porta", '-U', "postgres.$Ref", '-d', 'postgres', '-X', '-q', '-v', 'ON_ERROR_STOP=1')

  # O banco precisa estar vazio
  $tabelas = & $psql @conexao -A -t -c "select count(*) from pg_tables where schemaname in ('public', 'interno')"
  if ($LASTEXITCODE -ne 0) { Parar 'Não conectou. Confira a senha, o -Ref e o -Servidor.' }
  if ([int]$tabelas -gt 0) { Parar "Este banco já tem $tabelas tabela(s). A montagem só roda num projeto novo e vazio." }

  foreach ($m in $migrations) {
    Write-Host "Aplicando $($m.Name)"
    & $psql @conexao -1 -f $m.FullName
    if ($LASTEXITCODE -ne 0) { Parar "Falhou em $($m.Name). Nada desta migration ficou gravado (rodou numa transação só)." }
  }
  Write-Host 'Inserindo os dados fictícios'
  & $psql @conexao -1 -f $dados
  if ($LASTEXITCODE -ne 0) { Parar 'Falhou nos dados fictícios.' }
}
finally {
  Remove-Item Env:PGPASSWORD -ErrorAction SilentlyContinue
  [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($ponteiro)
}
Write-Host "`nHomologação montada. Próximos passos em docs/10-AMBIENTE-DE-HOMOLOGACAO.md (login Google de teste, .env.homologacao.local)." -ForegroundColor Green
