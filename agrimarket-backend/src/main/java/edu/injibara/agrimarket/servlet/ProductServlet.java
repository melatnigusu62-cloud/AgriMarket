package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.dao.ProductDAO;
import edu.injibara.agrimarket.model.Product;
import edu.injibara.agrimarket.network.udp.MarketAlertUDPServer;
import edu.injibara.agrimarket.network.udp.UDPBroadcaster;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.math.BigDecimal;
import java.sql.SQLException;
import java.util.Map;

@WebServlet("/api/products")

public class ProductServlet extends BaseJsonServlet {

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String q = req.getParameter("q"), loc = req.getParameter("location");
        String cat = req.getParameter("categoryId"), max = req.getParameter("maxPrice");
        Long categoryId = (cat != null && !cat.isBlank()) ? Long.parseLong(cat) : null;
        BigDecimal maxPrice = (max != null && !max.isBlank()) ? new BigDecimal(max) : null;
        try {
            writeJson(resp, HttpServletResponse.SC_OK, productDAO.search(q, categoryId, loc, maxPrice));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Product p = readBody(req, Product.class);
        if (p == null || p.getProductName() == null || p.getProductName().isBlank() || p.getPrice() == null) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Product name and price are required.");
            return;
        }
        if (p.getPrice().compareTo(BigDecimal.ZERO) <= 0 || p.getQuantity() < 0) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Price must be greater than 0 and quantity cannot be negative.");
            return;
        }
        if (p == null || p.getProductName() == null || p.getPrice() == null) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "productName, sellerId, categoryId, price, and quantity are required.");
            return;
        }
        try {
            Product created = productDAO.create(p);
            UDPBroadcaster.broadcastAlert("localhost", MarketAlertUDPServer.PORT,
                    "NEW_PRODUCT|" + created.getProductName() + "|" + created.getPrice() + " ETB");
            writeJson(resp, HttpServletResponse.SC_CREATED, created);
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        Product p = readBody(req, Product.class);
        if (p == null || p.getProductId() <= 0 || p.getPrice() == null) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Valid productId and price are required.");
            return;
        }
        if (p.getPrice().compareTo(BigDecimal.ZERO) <= 0 || p.getQuantity() < 0) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Price must be greater than 0 and quantity cannot be negative.");
            return;
        }
        if (p == null || p.getProductId() <= 0) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "Valid productId is required.");
            return;
        }
        try {
            if (!productDAO.update(p)) { writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Product not found."); return; }
            UDPBroadcaster.broadcastAlert("localhost", MarketAlertUDPServer.PORT,
                    "PRICE_UPDATE|" + p.getProductName() + "|" + p.getPrice() + " ETB");
            writeJson(resp, HttpServletResponse.SC_OK, Map.of("updated", true));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }
    private final ProductDAO productDAO = new ProductDAO();

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String id = req.getParameter("id");
        if (id == null || id.isBlank()) { writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "id is required."); return; }
        try {
            boolean deleted = productDAO.delete(Long.parseLong(id));
            writeJson(resp, deleted ? HttpServletResponse.SC_OK : HttpServletResponse.SC_NOT_FOUND, Map.of("deleted", deleted));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());


        }

    }
}