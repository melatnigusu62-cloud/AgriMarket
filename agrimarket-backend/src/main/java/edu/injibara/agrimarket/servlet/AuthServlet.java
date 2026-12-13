package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.dao.UserDAO;
import edu.injibara.agrimarket.factory.UserFactory;
import edu.injibara.agrimarket.model.User;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import java.util.Optional;

@WebServlet("/api/auth/*")
public class AuthServlet extends BaseJsonServlet {
    private final UserDAO userDAO = new UserDAO();

    private static class AuthPayload {
        String name, email, password, phone, role, location;
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String path = req.getPathInfo();
        AuthPayload body = readBody(req, AuthPayload.class);
        if (body == null || body.email == null || body.password == null) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Email and password are required.");
            return;
        }
        try {
            if ("/register".equals(path)) {
                if (body.name == null || body.phone == null) {
                    writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Name and phone are required.");
                    return;
                }
                if (userDAO.findByEmail(body.email).isPresent()) {
                    writeError(resp, HttpServletResponse.SC_CONFLICT, "Email already registered.");
                    return;
                }
                User created = userDAO.create(UserFactory.createUser(
                        body.name, body.email, body.password, body.phone, body.role, body.location));
                created.setPasswordHash(null);
                writeJson(resp, HttpServletResponse.SC_CREATED, created);
            } else if ("/login".equals(path)) {
                Optional<User> found = userDAO.findByEmail(body.email);
                if (found.isEmpty() || !found.get().getPasswordHash().equals(body.password)) {
                    writeError(resp, HttpServletResponse.SC_UNAUTHORIZED, "Invalid email or password.");
                    return;
                }
                User u = found.get();
                u.setPasswordHash(null);
                writeJson(resp, HttpServletResponse.SC_OK, Map.of("user", u));
            } else {
                writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Unknown auth endpoint.");
            }
        } catch (IllegalArgumentException e) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }
}