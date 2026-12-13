package edu.injibara.agrimarket.rmi;

import edu.injibara.agrimarket.model.ReportSummary;
import java.rmi.Remote;
import java.rmi.RemoteException;

public interface ReportService extends Remote {
    ReportSummary generateMarketplaceReport() throws RemoteException;
    String exportOrdersSummaryCsv() throws RemoteException;
}