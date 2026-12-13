package edu.injibara.agrimarket.dao;

import edu.injibara.agrimarket.config.DatabaseConfig;
import edu.injibara.agrimarket.model.Notification;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class NotificationDAO {
    public void create(long userId, Long orderId, String message, String channel) throws SQLException {
        String sql = "INSERT INTO notifications (user_id, order_id, message, channel) VALUES (?, ?, ?, ?)";
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            if (orderId != null) ps.setLong(2, orderId); else ps.setNull(2, Types.BIGINT);
            ps.setString(3, message);
            ps.setString(4, channel);
            ps.executeUpdate();
        }
    }

    public List<Notification> findByUser(long userId) throws SQLException {
        String sql = "SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50";
        List<Notification> list = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, userId);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    Notification n = new Notification();
                    n.setNotificationId(rs.getLong("notification_id"));
                    n.setUserId(rs.getLong("user_id"));
                    long oid = rs.getLong("order_id");
                    n.setOrderId(rs.wasNull() ? null : oid);
                    n.setMessage(rs.getString("message"));
                    n.setChannel(rs.getString("channel"));
                    n.setRead(rs.getBoolean("is_read"));
                    n.setCreatedAt(rs.getTimestamp("created_at"));
                    list.add(n);
                }
            }
        }
        return list;
    }

    public boolean markRead(long notificationId) throws SQLException {
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement("UPDATE notifications SET is_read = TRUE WHERE notification_id = ?")) {
            ps.setLong(1, notificationId);
            return ps.executeUpdate() > 0;
        }
    }
}