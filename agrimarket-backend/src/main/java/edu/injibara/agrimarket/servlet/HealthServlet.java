package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.config.DatabaseConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.Connection;
import java.util.Map;

@WebServlet("/api/health")
public class HealthServlet extends BaseJsonServlet {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try (Connection conn = DatabaseConfig.getInstance().getConnection()) {
            writeJson(resp, HttpServletResponse.SC_OK,
                    Map.of("service", "AgriMarket API", "database", conn.isValid(2) ? "CONNECTED" : "DOWN"));
        } catch (Exception e) {
            writeJson(resp, HttpServletResponse.SC_SERVICE_UNAVAILABLE,
                    Map.of("service", "AgriMarket API", "error", e.getMessage()));
        }
    }
}