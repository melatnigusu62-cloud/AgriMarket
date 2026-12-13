package edu.injibara.agrimarket;

import edu.injibara.agrimarket.config.DatabaseConfig;
import edu.injibara.agrimarket.dao.*;
import edu.injibara.agrimarket.model.*;
import edu.injibara.agrimarket.rmi.ReportServiceImpl;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import java.sql.Connection;
import java.util.List;
import static org.junit.jupiter.api.Assertions.*;

class AgriMarketIntegrationTest {

    @Test
    void singletonDatabaseConfigConnectsToPostgres() throws Exception {
        DatabaseConfig c1 = DatabaseConfig.getInstance();
        DatabaseConfig c2 = DatabaseConfig.getInstance();
        assertSame(c1, c2, "DatabaseConfig must return the same Singleton instance");

        try (Connection conn = c1.getConnection()) {
            assertTrue(conn.isValid(2));
        }
    }

    @Test
    void loadsSeededCategoriesAndProducts() throws Exception {
        List<Category> categories = new CategoryDAO().findAll();
        assertFalse(categories.isEmpty(), "Seeded categories should not be empty");

        List<Product> products = new ProductDAO().search(null, null, "Injibara", new BigDecimal("1000"));
        assertFalse(products.isEmpty(), "Should find Injibara products under 1000 ETB");
    }

    @Test
    void rejectsOrderExceedingAvailableStock() {
        OrderDAO orderDAO = new OrderDAO();
        assertThrows(IllegalArgumentException.class, () ->
                orderDAO.createOrder(3L, 1L, 999999, "Too large"));
    }

    @Test
    void rmiReportServiceGeneratesSummaryAndCsv() throws Exception {
        ReportServiceImpl reportService = new ReportServiceImpl();
        ReportSummary summary = reportService.generateMarketplaceReport();
        assertTrue(summary.getTotalUsers() >= 1);
        assertTrue(summary.getTotalProducts() >= 1);

        String csv = reportService.exportOrdersSummaryCsv();
        assertTrue(csv.startsWith("order_id,buyer,product"));
    }
}