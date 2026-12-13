package edu.injibara.agrimarket.dao;

import edu.injibara.agrimarket.config.DatabaseConfig;
import edu.injibara.agrimarket.model.Category;
import java.sql.*;
import java.util.ArrayList;
import java.util.List;

public class CategoryDAO {
    public List<Category> findAll() throws SQLException {
        List<Category> list = new ArrayList<>();
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             Statement st = conn.createStatement();
             ResultSet rs = st.executeQuery("SELECT category_id, category_name, description FROM categories ORDER BY category_name")) {
            while (rs.next()) {
                Category c = new Category();
                c.setCategoryId(rs.getLong("category_id"));
                c.setCategoryName(rs.getString("category_name"));
                c.setDescription(rs.getString("description"));
                list.add(c);
            }
        }
        return list;
    }

    public Category create(Category c) throws SQLException {
        String sql = "INSERT INTO categories (category_name, description) VALUES (?, ?) RETURNING category_id";
        try (Connection conn = DatabaseConfig.getInstance().getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, c.getCategoryName());
            ps.setString(2, c.getDescription());
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) c.setCategoryId(rs.getLong("category_id"));
            }
        }
        return c;
    }
}