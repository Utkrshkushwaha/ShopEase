package com.utkrsh.shopease.config;

import org.hibernate.dialect.MySQLDialect;

public class TiDBDialect extends MySQLDialect {

    @Override
    protected boolean supportsAliasLocks() {
        return false;
    }
}
