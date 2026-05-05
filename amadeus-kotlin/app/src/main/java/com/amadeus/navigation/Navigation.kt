package com.amadeus.navigation

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.NavHostController
import androidx.navigation.compose.*
import com.amadeus.ui.screens.*
import com.amadeus.viewmodel.AmadeusViewModel

sealed class Screen(val route: String, val label: String, val icon: ImageVector) {
    object Chat : Screen("chat", "Chat", Icons.Default.Chat)
    object Tasks : Screen("tasks", "Quests", Icons.Default.CheckCircle)
    object Habits : Screen("habits", "Habits", Icons.Default.Loop)
    object Stats : Screen("stats", "Stats", Icons.Default.BarChart)
    object Hub : Screen("hub", "Hub", Icons.Default.GridView)
}

val bottomNavScreens = listOf(Screen.Chat, Screen.Tasks, Screen.Habits, Screen.Stats, Screen.Hub)

@Composable
fun AmadeusNavGraph(navController: NavHostController, vm: AmadeusViewModel) {
    NavHost(navController = navController, startDestination = Screen.Chat.route) {
        composable(Screen.Chat.route) { ChatScreen(vm) }
        composable(Screen.Tasks.route) { TasksScreen(vm, navController) }
        composable(Screen.Habits.route) { HabitsScreen(vm) }
        composable(Screen.Stats.route) { StatsScreen(vm) }
        composable(Screen.Hub.route) { HubScreen(vm, navController) }
        composable("pokemon") { PokemonScreen(vm) }
        composable("worldline") { WorldlineScreen(vm) }
        composable("verification") { VerificationScreen(vm, navController) }
        composable("settings") { SettingsScreen(vm) }
        composable("finance") { FinanceScreen(vm) }
        composable("store") { StoreScreen(vm) }
    }
}

fun NavHostController.navigateSingleTop(route: String) {
    navigate(route) {
        popUpTo(graph.findStartDestination().id) { saveState = true }
        launchSingleTop = true
        restoreState = true
    }
}
