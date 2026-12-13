package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.dao.UserDAO;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

@WebServlet("/api/users")
public class UserServlet extends BaseJsonServlet {
    private final UserDAO userDAO = new UserDAO();
    private static class TogglePayload { long userId; boolean active; }

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        if ("PATCH".equalsIgnoreCase(req.getMethod())) doPatch(req, resp);
        else super.service(req, resp);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            writeJson(resp, HttpServletResponse.SC_OK, userDAO.findAll());
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }

    protected void doPatch(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        TogglePayload body = readBody(req, TogglePayload.class);
        if (body == null || body.userId <= 0) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Valid userId is required.");
            return;
        }
        try {
            boolean ok = userDAO.setActive(body.userId, body.active);
            writeJson(resp, ok ? HttpServletResponse.SC_OK : HttpServletResponse.SC_NOT_FOUND, Map.of("updated", ok));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }
}