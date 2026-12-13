package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.dao.NotificationDAO;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;

@WebServlet("/api/notifications")
public class NotificationServlet extends BaseJsonServlet {
    private final NotificationDAO notificationDAO = new NotificationDAO();

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        if ("PATCH".equalsIgnoreCase(req.getMethod())) doPatch(req, resp);
        else super.service(req, resp);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String uid = req.getParameter("userId");
        if (uid == null || uid.isBlank()) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "userId is required.");
            return;
        }
        try {
            writeJson(resp, HttpServletResponse.SC_OK, notificationDAO.findByUser(Long.parseLong(uid)));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }

    protected void doPatch(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String id = req.getParameter("id");
        if (id == null || id.isBlank()) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "id is required.");
            return;
        }
        try {
            boolean updated = notificationDAO.markRead(Long.parseLong(id));
            writeJson(resp, updated ? HttpServletResponse.SC_OK : HttpServletResponse.SC_NOT_FOUND, Map.of("read", updated));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }
}