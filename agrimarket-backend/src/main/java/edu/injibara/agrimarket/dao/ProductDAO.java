package edu.injibara.agrimarket.dao;

import edu.injibara.agrimarket.config.DatabaseConfig;
import edu.injibara.agrimarket.model.Product;

import java.math.BigDecimal;
import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

public class ProductDAO {

    public List<Product> search(String query, Long categoryId, String location, BigDecimal maxPrice) throws SQLException {
        StringBuilder sql = new StringBuilder(
                "SELECT p.*, u.name AS seller_name, u.phone AS seller_phone, c.category_name " +
                        "FROM products p " +
                        "JOIN users u ON p.seller_id = u.user_id " +
                        "JOIN categories c ON p.category_id = c.category_id " +
                        "WHERE 1=1 "
        );
        List<Object> params = new ArrayList<>();

        if (query != null && !query.isBlank()) {
            sql.append("AND (LOWER(p.product_name) LIKE ? OR LOWER(p.description) LIKE ?) ");
            String pattern = "%" + query.trim().toLowerCase() + "%";
            params.add(pattern);
            params.add(pattern);
        }
        if (categoryId != null) {
            sql.append("AND p.category_id = ? ");
            params.add(categoryId);
        }
        if (location != null && !location.isBlank()) {
            sql.append("AND LOWER(p.location) LIKE ? ");
            params.add("%" + location.trim().toLowerCase() + "%");
        }
        if (maxPrice != null) {
            sql.append("AND p.price <= ? ");
            params.add(maxPrice);
        }
        sql.append("ORDER BY p.created_at DESC");

        List<Product> results = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    results.add(mapRow(rs));
                }
            }
        }
        return results;
    }

    public Optional<Product> findById(long productId) throws SQLException {
        String sql = "SELECT p.*, u.name AS seller_name, u.phone AS seller_phone, c.category_name " +
                "FROM products p " +
                "JOIN users u ON p.seller_id = u.user_id " +
                "JOIN categories c ON p.category_id = c.category_id " +
                "WHERE p.product_id = ?";
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, productId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? Optional.of(mapRow(rs)) : Optional.empty();
            }
        }
    }

    public Product create(Product product) throws SQLException {
        String sql = "INSERT INTO products (seller_id, category_id, product_name, description, price, quantity, unit, location, image_path) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING product_id, created_at";
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, product.getSellerId());
            ps.setLong(2, product.getCategoryId());
            ps.setString(3, product.getProductName());
            ps.setString(4, product.getDescription());
            ps.setBigDecimal(5, product.getPrice());
            ps.setInt(6, product.getQuantity());
            ps.setString(7, product.getUnit() == null || product.getUnit().isBlank() ? "kg" : product.getUnit());
            ps.setString(8, product.getLocation() == null || product.getLocation().isBlank() ? "Injibara" : product.getLocation());
            ps.setString(9, product.getImagePath());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    product.setProductId(rs.getLong("product_id"));
                    product.setCreatedAt(rs.getTimestamp("created_at"));
                }
            }
        }
        return findById(product.getProductId()).orElse(product);
    }

    public boolean update(Product p) throws SQLException {
        String sql = "UPDATE products SET category_id=?, product_name=?, description=?, price=?, quantity=?, unit=?, location=?, updated_at=CURRENT_TIMESTAMP WHERE product_id=?";
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setLong(1, p.getCategoryId());
            ps.setString(2, p.getProductName());
            ps.setString(3, p.getDescription());
            ps.setBigDecimal(4, p.getPrice());
            ps.setInt(5, p.getQuantity());
            ps.setString(6, p.getUnit());
            ps.setString(7, p.getLocation());
            ps.setLong(8, p.getProductId());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean delete(long productId) throws SQLException {
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement("DELETE FROM products WHERE product_id = ?")) {
            ps.setLong(1, productId);
            return ps.executeUpdate() > 0;
        }
    }

    public int countAll() throws SQLException {
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery("SELECT COUNT(*) FROM products")) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    private static Product mapRow(ResultSet rs) throws SQLException {
        Product p = new Product();
        p.setProductId(rs.getLong("product_id"));
        p.setSellerId(rs.getLong("seller_id"));
        p.setSellerName(rs.getString("seller_name"));
        p.setSellerPhone(rs.getString("seller_phone"));
        p.setCategoryId(rs.getLong("category_id"));
        p.setCategoryName(rs.getString("category_name"));
        p.setProductName(rs.getString("product_name"));
        p.setDescription(rs.getString("description"));
        p.setPrice(rs.getBigDecimal("price"));
        p.setQuantity(rs.getInt("quantity"));
        p.setUnit(rs.getString("unit"));
        p.setLocation(rs.getString("location"));
        p.setImagePath(rs.getString("image_path"));
        p.setCreatedAt(rs.getTimestamp("created_at"));
        return p;
    }
    public int getQuantityById(long productId) throws SQLException {
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement("SELECT quantity FROM products WHERE product_id = ?")) {
            ps.setLong(1, productId);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? rs.getInt("quantity") : -1;
            }
        }
    }

}
