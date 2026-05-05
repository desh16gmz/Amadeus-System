package com.amadeus

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.lifecycle.viewmodel.compose.viewModel
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.amadeus.navigation.*
import com.amadeus.ui.theme.AmadeusTheme
import com.amadeus.viewmodel.AmadeusViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            AmadeusTheme {
                AmadeusRoot()
            }
        }
    }
}

@Composable
fun AmadeusRoot() {
    val vm: AmadeusViewModel = viewModel()
    val state by vm.state.collectAsState()
    val navController = rememberNavController()
    val navBackStack by navController.currentBackStackEntryAsState()
    val currentRoute = navBackStack?.destination?.route

    Scaffold(
        modifier = Modifier.fillMaxSize(),
        bottomBar = {
            val bottomRoutes = bottomNavScreens.map { it.route }
            if (currentRoute in bottomRoutes) {
                NavigationBar(containerColor = com.amadeus.ui.theme.Card) {
                    bottomNavScreens.forEach { screen ->
                        NavigationBarItem(
                            icon = { Icon(screen.icon, contentDescription = screen.label) },
                            label = { Text(screen.label, style = MaterialTheme.typography.labelSmall) },
                            selected = currentRoute == screen.route,
                            onClick = { navController.navigateSingleTop(screen.route) },
                            colors = NavigationBarItemDefaults.colors(
                                selectedIconColor = com.amadeus.ui.theme.Primary,
                                selectedTextColor = com.amadeus.ui.theme.Primary,
                                unselectedIconColor = com.amadeus.ui.theme.Muted,
                                unselectedTextColor = com.amadeus.ui.theme.Muted,
                                indicatorColor = com.amadeus.ui.theme.Card
                            )
                        )
                    }
                }
            }
        }
    ) { paddingValues ->
        Box(modifier = Modifier.padding(paddingValues)) {
            AmadeusNavGraph(navController = navController, vm = vm)
        }

        // System message snackbar
        state.systemMessages.firstOrNull()?.let { msg ->
            LaunchedEffect(msg) {
                kotlinx.coroutines.delay(5000)
                vm.dismissSystemMessage(0)
            }
            Snackbar(
                modifier = Modifier.padding(paddingValues),
                action = {
                    TextButton(onClick = { vm.dismissSystemMessage(0) }) { Text("OK") }
                }
            ) { Text(msg) }
        }
    }
}
