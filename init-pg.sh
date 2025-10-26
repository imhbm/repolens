#!/bin/sh
# Custom PostgreSQL initialization script
set -e

# Modify pg_hba.conf to allow trust authentication from all hosts
echo "Configuring pg_hba.conf for trust authentication..."
cat > "$PGDATA/pg_hba.conf" <<EOF
# PostgreSQL Client Authentication Configuration File
# TYPE  DATABASE        USER            ADDRESS                 METHOD

# Allow all connections with trust (no password required)
local   all             all                                     trust
host    all             all             0.0.0.0/0               trust
host    all             all             ::/0                    trust

# Replication connections
local   replication     all                                     trust
host    replication     all             0.0.0.0/0               trust
host    replication     all             ::/0                    trust
EOF

echo "pg_hba.conf configured successfully"
