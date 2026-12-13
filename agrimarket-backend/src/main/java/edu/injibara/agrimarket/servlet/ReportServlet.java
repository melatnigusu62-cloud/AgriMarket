package edu.injibara.agrimarket.servlet;

import edu.injibara.agrimarket.rmi.RMIClientHelper;
import edu.injibara.agrimarket.rmi.RMIServerMain;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

@WebServlet("/api/reports")
public class ReportServlet extends BaseJsonServlet {
    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        try {
            if ("csv".equalsIgnoreCase(req.getParameter("format"))) {
                String csv = RMIClientHelper.fetchOrdersCsv("localhost", RMIServerMain.PORT);
                resp.setStatus(HttpServletResponse.SC_OK);
                resp.setContentType("text/csv");
                resp.setHeader("Content-Disposition", "attachment; filename=\"agrimarket-orders.csv\"");
                resp.getWriter().write(csv);
            } else {
                writeJson(resp, HttpServletResponse.SC_OK,
                        RMIClientHelper.fetchReport("localhost", RMIServerMain.PORT));
            }
        } catch (Exception e) {
            writeError(resp, HttpServletResponse.SC_BAD_GATEWAY,
                    "RMI unavailable (start RMIServerMain on port 1099 first): " + e.getMessage());
        }
    }
}