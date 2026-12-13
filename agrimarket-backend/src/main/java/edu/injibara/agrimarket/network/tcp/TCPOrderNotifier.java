package edu.injibara.agrimarket.network.tcp;

import java.io.*;
import java.net.InetSocketAddress;
import java.net.Socket;
import java.nio.charset.StandardCharsets;

public final class TCPOrderNotifier {
    private TCPOrderNotifier() {}

    public static boolean notifyOrderEvent(String host, int port, String payload) {
        try (Socket socket = new Socket()) {
            socket.connect(new InetSocketAddress(host, port), 1000);
            socket.setSoTimeout(1000);
            PrintWriter out = new PrintWriter(socket.getOutputStream(), true, StandardCharsets.UTF_8);
            BufferedReader in = new BufferedReader(new InputStreamReader(socket.getInputStream(), StandardCharsets.UTF_8));
            out.println(payload);
            return "ACK".equalsIgnoreCase(in.readLine());
        } catch (Exception e) {
            System.err.println("[TCP Notifier] Listener offline: " + e.getMessage());
            return false;
        }
    }
}