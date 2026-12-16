#!/bin/sh
cd "$(dirname "$0")" || exit 1
for engine in python3 /opt/homebrew/bin/python3 /usr/local/bin/python3 python; do
    if "$engine" -c "import sys;sys.exit(sys.version_info < (3,9))" 2>/dev/null; then
        "$engine" -B launch.py
        answer=$?
        if [ "$answer" -ne 0 ]; then
            printf '\n按回车关闭'
            read -r unused
        fi
        exit "$answer"
    fi
done
printf '需要 Python 3.9 或更高版本。按回车退出。'
read -r unused
