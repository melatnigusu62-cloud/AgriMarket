package edu.injibara.agrimarket.network.tcp;

import java.io.*;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class OrderNotificationTCPServer {
    public static final int PORT = 9090;

    public static void main(String[] args) {
        ExecutorService pool = Executors.newCachedThreadPool();
        System.out.println("[TCP] OrderNotificationTCPServer listening on port " + PORT);
        try (ServerSocket server = new ServerSocket(PORT)) {
            while (true) {
                Socket client = server.accept();
                pool.submit(() -> handle(client));
            }
        } catch (IOException e) {
            System.err.println("[TCP] Stopped: " + e.getMessage());
        } finally {
            pool.shutdown();
        }
    }

    private static void handle(Socket client) {
        try (Socket s = client;
             BufferedReader in = new BufferedReader(new InputStreamReader(s.getInputStream(), StandardCharsets.UTF_8));
             PrintWriter out = new PrintWriter(s.getOutputStream(), true, StandardCharsets.UTF_8)) {
            String msg;
            while ((msg = in.readLine()) != null) {
                System.out.println("[TCP EVENT] " + Instant.now() + " | " + msg);
                out.println("ACK");
            }
        } catch (IOException e) {
            System.err.println("[TCP] Client error: " + e.getMessage());
        }
    }
}