package edu.injibara.agrimarket.rmi;

import edu.injibara.agrimarket.model.ReportSummary;
import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;

public final class RMIClientHelper {
    private RMIClientHelper() {}

    public static ReportSummary fetchReport(String host, int port) throws Exception {
        Registry registry = LocateRegistry.getRegistry(host, port);
        ReportService service = (ReportService) registry.lookup(RMIServerMain.SERVICE_NAME);
        return service.generateMarketplaceReport();
    }

    public static String fetchOrdersCsv(String host, int port) throws Exception {
        Registry registry = LocateRegistry.getRegistry(host, port);
        ReportService service = (ReportService) registry.lookup(RMIServerMain.SERVICE_NAME);
        return service.exportOrdersSummaryCsv();
    }
}