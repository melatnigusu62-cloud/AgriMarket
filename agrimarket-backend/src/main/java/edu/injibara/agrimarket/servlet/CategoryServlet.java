package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.dao.CategoryDAO;
import edu.injibara.agrimarket.model.Category;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;

@WebServlet("/api/categories")
public class CategoryServlet extends BaseJsonServlet {
    private final CategoryDAO categoryDAO = new CategoryDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            writeJson(resp, HttpServletResponse.SC_OK, categoryDAO.findAll());
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Category body = readBody(req, Category.class);
        if (body == null || body.getCategoryName() == null || body.getCategoryName().isBlank()) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "categoryName is required.");
            return;
        }
        try {
            writeJson(resp, HttpServletResponse.SC_CREATED, categoryDAO.create(body));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }
}