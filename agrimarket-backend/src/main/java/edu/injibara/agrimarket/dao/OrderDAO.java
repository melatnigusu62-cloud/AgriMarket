package edu.injibara.agrimarket.dao;

import edu.injibara.agrimarket.config.DatabaseConfig;
import edu.injibara.agrimarket.model.Order;
import java.math.BigDecimal;
import java.sql.*;
import java.util.*;

public class OrderDAO {
    public List<Order> findOrders(Long buyerId, Long sellerId) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT o.*, b.name AS buyer_name, p.product_name, p.seller_id " +
                        "FROM orders o JOIN users b ON o.buyer_id = b.user_id " +
                        "JOIN products p ON o.product_id = p.product_id WHERE 1=1 "
        );
        List<Object> params = new ArrayList<>();
        if (buyerId != null) { sql.append("AND o.buyer_id = ? "); params.add(buyerId); }
        if (sellerId != null) { sql.append("AND p.seller_id = ? "); params.add(sellerId); }
        sql.append("ORDER BY o.order_date DESC");

        List<Order> list = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) ps.setObject(i + 1, params.get(i));
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) list.add(mapRow(rs));
            }
        }
        return list;
    }

    public Order createOrder(long buyerId, long productId, int quantity, String notes) throws SQLException {
        try (Connection conn = DatabaseConfig.getInstance().getConnection()) {
            conn.setAutoCommit(false);
            try {
                BigDecimal unitPrice;
                int available;
                try (PreparedStatement check = conn.prepareStatement("SELECT price, quantity FROM products WHERE product_id = ? FOR UPDATE")) {
                    check.setLong(1, productId);
                    try (ResultSet rs = check.executeQuery()) {
                        if (!rs.next()) throw new IllegalArgumentException("Product not found.");
                        unitPrice = rs.getBigDecimal("price");
                        available = rs.getInt("quantity");
                    }
                }
                if (quantity <= 0 || quantity > available) {
                    throw new IllegalArgumentException("Insufficient stock. Available: " + available);
                }
                long orderId;
                try (PreparedStatement ins = conn.prepareStatement(
                        "INSERT INTO orders (buyer_id, product_id, quantity, total_price, status, notes) VALUES (?, ?, ?, ?, 'PENDING', ?) RETURNING order_id")) {
                    ins.setLong(1, buyerId);
                    ins.setLong(2, productId);
                    ins.setInt(3, quantity);
                    ins.setBigDecimal(4, unitPrice.multiply(BigDecimal.valueOf(quantity)));
                    ins.setString(5, notes);
                    try (ResultSet rs = ins.executeQuery()) { rs.next(); orderId = rs.getLong("order_id"); }
                }
                try (PreparedStatement upd = conn.prepareStatement("UPDATE products SET quantity = quantity - ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?")) {
                    upd.setInt(1, quantity);
                    upd.setLong(2, productId);
                    upd.executeUpdate();
                }
                conn.commit();
                return findById(orderId);
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public Order findById(long orderId) throws SQLException {
        String sql = "SELECT o.*, b.name AS buyer_name, p.product_name, p.seller_id FROM orders o JOIN users b ON o.buyer_id = b.user_id JOIN products p ON o.product_id = p.product_id WHERE o.order_id = ?";
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, orderId);
            try (ResultSet rs = ps.executeQuery()) {
                if (!rs.next()) throw new IllegalArgumentException("Order not found: " + orderId);
                return mapRow(rs);
            }
        }
    }

    public boolean updateStatus(long orderId, String newStatus) throws SQLException {
        String target = newStatus.trim().toUpperCase();
        try (Connection conn = DatabaseConfig.getInstance().getConnection()) {
            conn.setAutoCommit(false);
            try {
                String currentStatus;
                long productId;
                int qty;
                try (PreparedStatement sel = conn.prepareStatement(
                        "SELECT status, product_id, quantity FROM orders WHERE order_id = ? FOR UPDATE")) {
                    sel.setLong(1, orderId);
                    try (ResultSet rs = sel.executeQuery()) {
                        if (!rs.next()) return false;
                        currentStatus = rs.getString("status");
                        productId = rs.getLong("product_id");
                        qty = rs.getInt("quantity");
                    }
                }

                boolean isReturningStock = "CANCELLED".equals(target) || "REJECTED".equals(target);
                if ("COMPLETED".equals(currentStatus) && isReturningStock) {
                    throw new IllegalArgumentException("Completed orders cannot be cancelled.");
                }
                boolean wasActive = "PENDING".equals(currentStatus) || "ACCEPTED".equals(currentStatus);
                if (wasActive && isReturningStock) {
                    try (PreparedStatement restore = conn.prepareStatement(
                            "UPDATE products SET quantity = quantity + ?, updated_at = CURRENT_TIMESTAMP WHERE product_id = ?")) {
                        restore.setInt(1, qty);
                        restore.setLong(2, productId);
                        restore.executeUpdate();
                    }
                }

                try (PreparedStatement upd = conn.prepareStatement(
                        "UPDATE orders SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE order_id = ?")) {
                    upd.setString(1, target);
                    upd.setLong(2, orderId);
                    upd.executeUpdate();
                }
                conn.commit();
                return true;
            } catch (Exception ex) {
                conn.rollback();
                throw ex;
            } finally {
                conn.setAutoCommit(true);
            }
        }
    }

    public Map<String, Integer> countByStatus() throws SQLException {
        Map<String, Integer> counts = new LinkedHashMap<>();
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery("SELECT status, COUNT(*) AS cnt FROM orders GROUP BY status")) {
            while (rs.next()) counts.put(rs.getString("status"), rs.getInt("cnt"));
        }
        return counts;
    }

    public BigDecimal sumTotalValue() throws SQLException {
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery("SELECT COALESCE(SUM(total_price), 0) FROM orders WHERE status <> 'REJECTED'")) {
            return rs.next() ? rs.getBigDecimal(1) : BigDecimal.ZERO;
        }
    }

    private static Order mapRow(ResultSet rs) throws SQLException {
        Order o = new Order();
        o.setOrderId(rs.getLong("order_id"));
        o.setBuyerId(rs.getLong("buyer_id"));
        o.setBuyerName(rs.getString("buyer_name"));
        o.setProductId(rs.getLong("product_id"));
        o.setProductName(rs.getString("product_name"));
        o.setSellerId(rs.getLong("seller_id"));
        o.setQuantity(rs.getInt("quantity"));
        o.setTotalPrice(rs.getBigDecimal("total_price"));
        o.setStatus(rs.getString("status"));
        o.setNotes(rs.getString("notes"));
        o.setOrderDate(rs.getTimestamp("order_date"));
        return o;
    }

}