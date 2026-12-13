package edu.injibara.agrimarket.rmi;

import edu.injibara.agrimarket.dao.*;
import edu.injibara.agrimarket.model.*;
import java.rmi.RemoteException;
import java.rmi.server.UnicastRemoteObject;
import java.sql.SQLException;
import java.time.Instant;
import java.util.List;
import java.util.Map;

public class ReportServiceImpl extends UnicastRemoteObject implements ReportService {
    private static final long serialVersionUID = 1L;
    private final transient UserDAO userDAO = new UserDAO();
    private final transient ProductDAO productDAO = new ProductDAO();
    private final transient OrderDAO orderDAO = new OrderDAO();

    public ReportServiceImpl() throws RemoteException { super(); }

    @Override
    public ReportSummary generateMarketplaceReport() throws RemoteException {
        try {
            ReportSummary summary = new ReportSummary();
            summary.setTotalUsers(userDAO.countAll());
            summary.setTotalProducts(productDAO.countAll());
            Map<String, Integer> byStatus = orderDAO.countByStatus();
            summary.setOrdersByStatus(byStatus);
            summary.setTotalOrders(byStatus.values().stream().mapToInt(Integer::intValue).sum());
            summary.setTotalOrderValue(orderDAO.sumTotalValue());
            summary.setGeneratedAt(Instant.now().toString());
            return summary;
        } catch (SQLException e) {
            throw new RemoteException("Report generation failed", e);
        }
    }

    @Override
    public String exportOrdersSummaryCsv() throws RemoteException {
        try {
            List<Order> orders = orderDAO.findOrders(null, null);
            StringBuilder csv = new StringBuilder("order_id,buyer,product,quantity,total_price,status,order_date\n");
            for (Order o : orders) {
                csv.append(o.getOrderId()).append(',')
                        .append(csvEscape(o.getBuyerName())).append(',')
                        .append(csvEscape(o.getProductName())).append(',')
                        .append(o.getQuantity()).append(',')
                        .append(o.getTotalPrice()).append(',')
                        .append(o.getStatus()).append(',')
                        .append(o.getOrderDate()).append('\n');
            }
            return csv.toString();
        } catch (SQLException e) {
            throw new RemoteException("CSV export failed", e);
        }
    }

    private static String csvEscape(String v) {
        return v == null ? "" : "\"" + v.replace("\"", "\"\"") + "\"";
    }
}