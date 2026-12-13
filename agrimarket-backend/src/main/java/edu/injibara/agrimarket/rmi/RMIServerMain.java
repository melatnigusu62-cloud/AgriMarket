package edu.injibara.agrimarket.rmi;

import java.rmi.registry.LocateRegistry;
import java.rmi.registry.Registry;

public class RMIServerMain {
    public static final int PORT = 1099;
    public static final String SERVICE_NAME = "AgriMarketReportService";

    public static void main(String[] args) {
        try {
            ReportService service = new ReportServiceImpl();
            Registry registry = LocateRegistry.createRegistry(PORT);
            registry.rebind(SERVICE_NAME, service);
            System.out.println("[RMI] AgriMarketReportService bound on port " + PORT);
        } catch (Exception e) {
            e.printStackTrace();
        }
    }
}