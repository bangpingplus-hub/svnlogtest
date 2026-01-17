@echo off
set URL=%1
set DATE=%2
set CACHE_FILE=%3

echo 执行命令: svn log -r "{%DATE%}:HEAD" -v "%URL%"
echo 缓存文件: %CACHE_FILE%

svn log -r "{%DATE%}:HEAD" -v "%URL%" > %CACHE_FILE%

type %CACHE_FILE%
