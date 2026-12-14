package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.dao.NotificationDAO;
import edu.injibara.agrimarket.dao.OrderDAO;
import edu.injibara.agrimarket.model.Order;
import edu.injibara.agrimarket.network.tcp.OrderNotificationTCPServer;
import edu.injibara.agrimarket.network.tcp.TCPOrderNotifier;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.sql.SQLException;
import java.util.Map;
import edu.injibara.agrimarket.dao.ProductDAO;
import edu.injibara.agrimarket.network.udp.MarketAlertUDPServer;
import edu.injibara.agrimarket.network.udp.UDPBroadcaster;

@WebServlet("/api/orders")
public class OrderServlet extends BaseJsonServlet {
    private final OrderDAO orderDAO = new OrderDAO();
    private final ProductDAO productDAO = new ProductDAO();
    private final NotificationDAO notificationDAO = new NotificationDAO();
    private static class CreatePayload { long buyerId, productId; int quantity; String notes; }
    private static class StatusPayload { long orderId; String status; }

    @Override
    protected void service(HttpServletRequest req, HttpServletResponse resp) throws ServletException, IOException {
        if ("PATCH".equalsIgnoreCase(req.getMethod())) doPatch(req, resp);
        else super.service(req, resp);
    }

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        String b = req.getParameter("buyerId"), s = req.getParameter("sellerId");
        Long buyerId = (b != null && !b.isBlank()) ? Long.parseLong(b) : null;
        Long sellerId = (s != null && !s.isBlank()) ? Long.parseLong(s) : null;
        try {
            writeJson(resp, HttpServletResponse.SC_OK, orderDAO.findOrders(buyerId, sellerId));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        CreatePayload body = readBody(req, CreatePayload.class);
        if (body == null || body.buyerId <= 0 || body.productId <= 0 || body.quantity <= 0) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "buyerId, productId, and positive quantity are required.");
            return;
        }
        try {
            Order created = orderDAO.createOrder(body.buyerId, body.productId, body.quantity, body.notes);
            notificationDAO.create(

                    created.getSellerId(),
                    created.getOrderId(),
                    "New purchase request #" + created.getOrderId() + " for " + created.getQuantity() + " x " + created.getProductName(),
                    "TCP"
            );
            int remainingStock = productDAO.getQuantityById(created.getProductId());
            if (remainingStock == 0) {
                notificationDAO.create(
                        created.getSellerId(),
                        created.getOrderId(),
                        "OUT OF STOCK ALERT: \"" + created.getProductName() + "\" has reached 0 remaining. Please restock.",
                        "SYSTEM"
                );
                TCPOrderNotifier.notifyOrderEvent("localhost", OrderNotificationTCPServer.PORT,
                        "STOCK_FINISHED|product=" + created.getProductName() + "|sellerId=" + created.getSellerId());
                UDPBroadcaster.broadcastAlert("localhost", MarketAlertUDPServer.PORT,
                        "OUT_OF_STOCK|" + created.getProductName());
            }
            boolean tcpSent = TCPOrderNotifier.notifyOrderEvent("localhost", OrderNotificationTCPServer.PORT,
                    "ORDER_CREATED|orderId=" + created.getOrderId() + "|product=" + created.getProductName() + "|qty=" + created.getQuantity());
            writeJson(resp, HttpServletResponse.SC_CREATED, Map.of("order", created, "tcpNotified", tcpSent));
        } catch (IllegalArgumentException e) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, e.getMessage());
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }

    protected void doPatch(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        StatusPayload body = readBody(req, StatusPayload.class);
        if (body == null || body.orderId <= 0 || body.status == null) {
            writeError(resp, HttpServletResponse.SC_BAD_REQUEST, "orderId and status are required.");
            return;
        }
        try {
            boolean ok = orderDAO.updateStatus(body.orderId, body.status);
            Order order = orderDAO.findById(body.orderId);
            String statusUpper = body.status.trim().toUpperCase();
            if ("CANCELLED".equals(statusUpper)) {
                notificationDAO.create(
                        order.getSellerId(),
                        order.getOrderId(),
                        "Buyer cancelled order #" + order.getOrderId() + " (" + order.getProductName() + "). Stock restored.",
                        "TCP"
                );
            } else {
                notificationDAO.create(
                        order.getBuyerId(),
                        order.getOrderId(),
                        "Your order #" + order.getOrderId() + " (" + order.getProductName() + ") is now " + statusUpper,
                        "TCP"
                );
            }
            if (!ok) { writeError(resp, HttpServletResponse.SC_NOT_FOUND, "Order not found."); return; }
            boolean tcpSent = TCPOrderNotifier.notifyOrderEvent("localhost", OrderNotificationTCPServer.PORT,
                    "ORDER_STATUS_UPDATED|orderId=" + body.orderId + "|status=" + body.status.toUpperCase());
            writeJson(resp, HttpServletResponse.SC_OK, Map.of("updated", true, "tcpNotified", tcpSent));
        } catch (SQLException e) {
            writeError(resp, HttpServletResponse.SC_INTERNAL_SERVER_ERROR, e.getMessage());
        }
    }
}