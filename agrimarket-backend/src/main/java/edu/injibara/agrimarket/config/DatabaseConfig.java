package edu.injibara.agrimarket.config;

import java.io.IOException;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

public final class DatabaseConfig {
    private static volatile DatabaseConfig instance;
    private final String url;
    private final String username;
    private final String password;

    private DatabaseConfig() {
        Properties props = new Properties();
        try (InputStream is = DatabaseConfig.class.getClassLoader().getResourceAsStream("application.properties")) {
            if (is != null) props.load(is);
        } catch (IOException e) {
            throw new IllegalStateException("Failed to load application.properties", e);
        }

        this.url = props.getProperty("db.url", "jdbc:postgresql://localhost:5432/agrimarket_db");
        this.username = props.getProperty("db.user", "postgres");
        this.password = props.getProperty("db.password", "postgres");

        try {
            Class.forName("org.postgresql.Driver");
        } catch (ClassNotFoundException e) {
            throw new IllegalStateException("PostgreSQL JDBC Driver not found", e);
        }
    }

    public static DatabaseConfig getInstance() {
        if (instance == null) {
            synchronized (DatabaseConfig.class) {
                if (instance == null) instance = new DatabaseConfig();
            }
        }
        return instance;
    }

    public Connection getConnection() throws SQLException {
        return DriverManager.getConnection(url, username, password);
    }

    // Quick test: click the green Run arrow next to main()
    public static void main(String[] args) {
        try (Connection conn = DatabaseConfig.getInstance().getConnection()) {
            System.out.println("Connected to PostgreSQL! Valid=" + conn.isValid(2));
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}